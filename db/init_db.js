const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const applyTitleOrders = require('./apply_title_orders');
const ensureJournalSchema = require('./migrate_journal');
const { ensureAccountsSchema } = require('./migrate_accounts');
const { doodleForTitle } = require('./doodles');

const ROOT = path.join(__dirname, '..');
const SEED_PATH = path.join(ROOT, 'seed_data.json');
const DB_PATH = path.join(__dirname, 'mcu.db');
const COPERTINE_DIR = path.join(ROOT, 'copertine');

function main() {
  if (!fs.existsSync(SEED_PATH)) throw new Error('File seed_data.json non trovato nella root del progetto.');
  const seed = JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'));
  if (!Array.isArray(seed.fasi) || !Array.isArray(seed.film)) {
    throw new Error('seed_data.json deve contenere gli array "fasi" e "film".');
  }

  const db = new Database(DB_PATH);
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS fasi (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      ordine INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS film (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titolo TEXT NOT NULL,
      tipo TEXT NOT NULL DEFAULT 'film' CHECK (tipo IN ('film', 'serie')),
      anno_uscita INTEGER,
      data_uscita TEXT,
      sintesi TEXT,
      regista TEXT,
      stato TEXT NOT NULL CHECK (stato IN ('uscito', 'prossima_uscita')),
      nome_file_copertina TEXT,
      fase_id INTEGER,
      ordine_uscita INTEGER,
      ordine_cronologico INTEGER,
      doodle_svg TEXT,
      FOREIGN KEY (fase_id) REFERENCES fasi(id)
    );
    CREATE INDEX IF NOT EXISTS idx_film_fase ON film(fase_id);
    CREATE INDEX IF NOT EXISTS idx_film_stato ON film(stato);
  `);

  // Migra il database esistente senza eliminare righe o sovrascrivere i dati già presenti.
  const columns = new Set(db.prepare('PRAGMA table_info(film)').all().map((column) => column.name));
  if (!columns.has('ordine_uscita')) db.exec('ALTER TABLE film ADD COLUMN ordine_uscita INTEGER');
  if (!columns.has('ordine_cronologico')) db.exec('ALTER TABLE film ADD COLUMN ordine_cronologico INTEGER');
  ensureJournalSchema(db);
  ensureAccountsSchema(db);

  const insertFase = db.prepare('INSERT OR IGNORE INTO fasi (id, nome, ordine) VALUES (@id, @nome, @ordine)');
  const insertFilmIfMissing = db.prepare(`
    INSERT INTO film
      (titolo, tipo, anno_uscita, data_uscita, sintesi, regista, stato, nome_file_copertina, fase_id, doodle_svg)
    SELECT @titolo, @tipo, @anno_uscita, @data_uscita, @sintesi, @regista, @stato, @nome_file_copertina, @fase_id, @doodle_svg
    WHERE NOT EXISTS (SELECT 1 FROM film WHERE titolo = @titolo COLLATE NOCASE)
  `);
  const seedDatabase = db.transaction((data) => {
    for (const fase of data.fasi) insertFase.run(fase);
    for (const film of data.film) {
      insertFilmIfMissing.run({
        titolo: film.titolo,
        tipo: film.tipo,
        anno_uscita: film.anno_uscita,
        data_uscita: film.data_uscita,
        sintesi: film.sintesi,
        regista: film.regista,
        stato: film.stato,
        nome_file_copertina: film.nome_file_copertina,
        fase_id: film.fase_id,
        doodle_svg: doodleForTitle(film.titolo)
      });
    }
  });
  seedDatabase(seed);
  applyTitleOrders(db);

  const totals = db.prepare(`
    SELECT COUNT(*) AS titoli,
      SUM(CASE WHEN tipo = 'film' THEN 1 ELSE 0 END) AS film,
      SUM(CASE WHEN tipo = 'serie' THEN 1 ELSE 0 END) AS serie
    FROM film
  `).get();
  const orderCounts = db.prepare('SELECT COUNT(ordine_uscita) AS uscita, COUNT(ordine_cronologico) AS cronologico FROM film').get();
  const covers = db.prepare('SELECT nome_file_copertina FROM film').all().filter((film) =>
    film.nome_file_copertina && fs.existsSync(path.join(COPERTINE_DIR, film.nome_file_copertina))
  ).length;
  const doodles = db.prepare('SELECT COUNT(doodle_svg) AS disegni FROM film').get();
  const journal = db.prepare('SELECT COUNT(*) AS pagine, SUM(CASE WHEN visto = 1 THEN 1 ELSE 0 END) AS visti FROM journal').get();
  db.close();

  console.log('\nDatabase aggiornato senza rimuovere i dati esistenti.');
  console.log(`  Titoli: ${totals.titoli} (${totals.film} film, ${totals.serie} serie TV)`);
  console.log(`  Ordini assegnati: ${orderCounts.uscita} pubblicazione, ${orderCounts.cronologico} cronologico`);
  console.log(`  Copertine presenti: ${covers}`);
  console.log(`  Disegni del diario: ${doodles.disegni}`);
  console.log(`  Pagine del diario: ${journal.pagine || 0} (${journal.visti || 0} visti)`);
}

main();
