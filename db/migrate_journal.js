const { doodleForTitle } = require('./doodles');

/**
 * Migrazione idempotente del database:
 * - aggiunge `film.doodle_svg` se manca;
 * - crea la tabella `journal` se manca;
 * - completa i disegni mancanti senza mai toccare i film esistenti.
 */
function ensureJournalSchema(db) {
  const filmColumns = new Set(db.prepare('PRAGMA table_info(film)').all().map((column) => column.name));
  if (!filmColumns.has('doodle_svg')) {
    db.exec('ALTER TABLE film ADD COLUMN doodle_svg TEXT');
  }

  const journalExists = db.prepare(
    "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'journal'"
  ).get();

  if (!journalExists) {
    db.exec(`
      CREATE TABLE journal (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        film_id      INTEGER UNIQUE,
        visto        INTEGER NOT NULL DEFAULT 1 CHECK (visto IN (0, 1)),
        voto         INTEGER CHECK (voto BETWEEN 1 AND 5),
        note         TEXT,
        data_visione TEXT,
        doodle_svg   TEXT,
        FOREIGN KEY (film_id) REFERENCES film(id) ON DELETE CASCADE
      );
    `);
  }

  // Se esiste una tabella journal creata da una versione precedente, completa le colonne mancanti.
  const journalColumns = new Set(db.prepare('PRAGMA table_info(journal)').all().map((column) => column.name));
  const missingColumns = [
    ['film_id', 'INTEGER'],
    ['visto', 'INTEGER NOT NULL DEFAULT 1'],
    ['voto', 'INTEGER'],
    ['note', 'TEXT'],
    ['data_visione', 'TEXT'],
    ['doodle_svg', 'TEXT']
  ];
  for (const [name, definition] of missingColumns) {
    if (!journalColumns.has(name)) db.exec(`ALTER TABLE journal ADD COLUMN ${name} ${definition}`);
  }

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_journal_visto ON journal(visto);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_journal_film ON journal(film_id);
  `);

  // Ridisegna i doodle di tutti i film: la migrazione è idempotente e
  // aggiorna il database esistente con la versione colorata degli schizzi.
  const films = db.prepare('SELECT id, titolo, doodle_svg FROM film').all();
  const updateDoodle = db.prepare('UPDATE film SET doodle_svg = ? WHERE id = ?');
  const refreshDoodles = db.transaction(() => {
    for (const film of films) {
      const doodle = doodleForTitle(film.titolo);
      if (film.doodle_svg !== doodle) updateDoodle.run(doodle, film.id);
    }
  });
  refreshDoodles();

  // Anche le pagine del diario riprendono il doodle aggiornato del film.
  db.exec(`
    UPDATE journal
    SET doodle_svg = (
      SELECT film.doodle_svg FROM film WHERE film.id = journal.film_id
    )
    WHERE film_id IS NOT NULL;
  `);
}

module.exports = ensureJournalSchema;
