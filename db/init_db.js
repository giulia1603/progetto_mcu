/**
 * Inizializza e popola il database SQLite a partire da seed_data.json.
 *
 * Uso: npm run init-db
 */

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const ROOT = path.join(__dirname, '..');
const SEED_PATH = path.join(ROOT, 'seed_data.json');
const DB_PATH = path.join(__dirname, 'mcu.db');
const COPERTINE_DIR = path.join(ROOT, 'copertine');

const STATI_AMMESSI = ['uscito', 'prossima_uscita'];
const TIPI_AMMESSI = ['film', 'serie'];

function slugCopertina(titolo) {
  return titolo
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['\u2019]/g, '')
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') + '.jpg';
}

function errore(messaggio) {
  console.error('\n[ERRORE] ' + messaggio + '\n');
  process.exit(1);
}

function validaSeed(seed) {
  if (!seed || !Array.isArray(seed.fasi) || !Array.isArray(seed.film)) {
    errore('seed_data.json deve contenere gli array "fasi" e "film".');
  }

  const idFasi = new Set();
  for (const fase of seed.fasi) {
    if (!Number.isInteger(fase.id) || !fase.nome || !Number.isInteger(fase.ordine)) {
      errore('Fase non valida: ' + JSON.stringify(fase));
    }
    if (idFasi.has(fase.id)) {
      errore('ID fase duplicato: ' + fase.id);
    }
    idFasi.add(fase.id);
  }

  const titoli = new Set();
  for (const film of seed.film) {
    if (!film.titolo || !film.data_uscita || !film.regista) {
      errore('Film con campi obbligatori mancanti: ' + JSON.stringify(film));
    }
    if (!idFasi.has(film.fase_id)) {
      errore(`Il film "${film.titolo}" punta a una fase inesistente (${film.fase_id}).`);
    }
    if (!STATI_AMMESSI.includes(film.stato)) {
      errore(`Stato non valido per "${film.titolo}": ${film.stato}`);
    }
    if (!TIPI_AMMESSI.includes(film.tipo)) {
      errore(`Tipo non valido per "${film.titolo}": ${film.tipo}`);
    }
    if (!Number.isInteger(film.anno_uscita)) {
      errore(`Anno di uscita non valido per "${film.titolo}".`);
    }
    const atteso = slugCopertina(film.titolo);
    if (film.nome_file_copertina !== atteso) {
      errore(
        `Nome copertina non coerente per "${film.titolo}": ` +
        `atteso "${atteso}", trovato "${film.nome_file_copertina}".`
      );
    }
    if (titoli.has(film.titolo)) {
      errore('Film duplicato: ' + film.titolo);
    }
    titoli.add(film.titolo);
  }
}

function main() {
  if (!fs.existsSync(SEED_PATH)) {
    errore('File seed_data.json non trovato nella root del progetto.');
  }

  const seed = JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'));
  validaSeed(seed);

  // Ricrea il database da zero a ogni esecuzione.
  for (const suffisso of ['', '-wal', '-shm']) {
    const file = DB_PATH + suffisso;
    if (fs.existsSync(file)) {
      fs.rmSync(file, { force: true });
    }
  }

  fs.mkdirSync(COPERTINE_DIR, { recursive: true });

  const db = new Database(DB_PATH);
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE fasi (
      id     INTEGER PRIMARY KEY AUTOINCREMENT,
      nome   TEXT    NOT NULL,
      ordine INTEGER NOT NULL
    );

    CREATE TABLE film (
      id                  INTEGER PRIMARY KEY AUTOINCREMENT,
      titolo              TEXT    NOT NULL,
      tipo                TEXT    NOT NULL DEFAULT 'film' CHECK (tipo IN ('film', 'serie')),
      anno_uscita         INTEGER,
      data_uscita         TEXT,
      sintesi             TEXT,
      regista             TEXT,
      stato               TEXT    NOT NULL CHECK (stato IN ('uscito', 'prossima_uscita')),
      nome_file_copertina TEXT,
      fase_id             INTEGER,
      FOREIGN KEY (fase_id) REFERENCES fasi(id)
    );

    CREATE INDEX idx_film_fase  ON film(fase_id);
    CREATE INDEX idx_film_stato ON film(stato);
  `);

  const insertFase = db.prepare(
    'INSERT INTO fasi (id, nome, ordine) VALUES (@id, @nome, @ordine)'
  );
  const insertFilm = db.prepare(`
    INSERT INTO film
      (titolo, tipo, anno_uscita, data_uscita, sintesi, regista, stato, nome_file_copertina, fase_id)
    VALUES
      (@titolo, @tipo, @anno_uscita, @data_uscita, @sintesi, @regista, @stato, @nome_file_copertina, @fase_id)
  `);

  const popola = db.transaction((dati) => {
    for (const fase of dati.fasi) {
      insertFase.run(fase);
    }
    for (const film of dati.film) {
      insertFilm.run({
        titolo: film.titolo,
        tipo: film.tipo,
        anno_uscita: film.anno_uscita,
        data_uscita: film.data_uscita,
        sintesi: film.sintesi,
        regista: film.regista,
        stato: film.stato,
        nome_file_copertina: film.nome_file_copertina,
        fase_id: film.fase_id
      });
    }
  });

  popola(seed);

  const totaleTitoli = db.prepare('SELECT COUNT(*) AS n FROM film').get().n;
  const totaleFasi = db.prepare('SELECT COUNT(*) AS n FROM fasi').get().n;
  const totaleFilm = db.prepare("SELECT COUNT(*) AS n FROM film WHERE tipo = 'film'").get().n;
  const totaleSerie = db.prepare("SELECT COUNT(*) AS n FROM film WHERE tipo = 'serie'").get().n;
  const usciti = db.prepare("SELECT COUNT(*) AS n FROM film WHERE stato = 'uscito'").get().n;
  const prossime = db.prepare("SELECT COUNT(*) AS n FROM film WHERE stato = 'prossima_uscita'").get().n;

  const copertinePresenti = seed.film.filter((film) =>
    fs.existsSync(path.join(COPERTINE_DIR, film.nome_file_copertina))
  ).length;

  db.close();

  console.log('\nDatabase creato: db/mcu.db');
  console.log(`  Fasi:              ${totaleFasi}`);
  console.log(`  Titoli:            ${totaleTitoli} (${totaleFilm} film, ${totaleSerie} serie TV)`);
  console.log(`  Stato:             ${usciti} usciti, ${prossime} in arrivo`);
  console.log(`  Copertine trovate: ${copertinePresenti}/${totaleTitoli}`);
  console.log('\nAvvia il sito con: npm start\n');
}

main();
