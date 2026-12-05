/**
 * Migrazione idempotente per profili social:
 * - users.avatar (TEXT, default 'ironman');
 * - tabella amicizie con vincolo UNIQUE, foreign key verso users e stato
 *   della richiesta (pending / accepted);
 * - controllo di sicurezza sulle colonne del catalogo usate dal confronto gusti.
 *
 * Usa solo ALTER TABLE ... ADD COLUMN e CREATE TABLE IF NOT EXISTS: i dati
 * esistenti (utenti, film, diario) non vengono mai cancellati o riscritti.
 */
function ensureSocialSchema(db) {
  const userColumns = new Set(db.prepare('PRAGMA table_info(users)').all().map((column) => column.name));
  if (!userColumns.has('avatar')) {
    db.exec("ALTER TABLE users ADD COLUMN avatar TEXT NOT NULL DEFAULT 'ironman'");
  }

  // Rete di sicurezza: le colonne del catalogo servono al motore dei gusti.
  // Se una versione molto vecchia del DB non le avesse, vengono aggiunte senza
  // toccare le righe esistenti.
  const filmColumns = new Set(db.prepare('PRAGMA table_info(film)').all().map((column) => column.name));
  const filmAdditions = [
    ['tipo', "TEXT NOT NULL DEFAULT 'film'"],
    ['anno_uscita', 'INTEGER'],
    ['data_uscita', 'TEXT'],
    ['sintesi', 'TEXT'],
    ['regista', 'TEXT'],
    ['stato', "TEXT NOT NULL DEFAULT 'uscito'"],
    ['nome_file_copertina', 'TEXT'],
    ['fase_id', 'INTEGER']
  ];
  for (const [name, definition] of filmAdditions) {
    if (!filmColumns.has(name)) db.exec(`ALTER TABLE film ADD COLUMN ${name} ${definition}`);
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS amicizie (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      utente_id INTEGER NOT NULL,
      amico_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted')),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (utente_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (amico_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE (utente_id, amico_id),
      CHECK (utente_id <> amico_id)
    );
    CREATE INDEX IF NOT EXISTS idx_amicizie_utente ON amicizie(utente_id);
    CREATE INDEX IF NOT EXISTS idx_amicizie_amico ON amicizie(amico_id);
  `);

  // Migrazione delle amicizie create prima dell'introduzione delle richieste:
  // erano già attive, quindi vanno marcate come accettate. L'UPDATE viene
  // eseguito solo alla creazione della colonna per non toccare le richieste
  // pendenti ai riavvii successivi.
  const friendshipColumns = new Set(db.prepare('PRAGMA table_info(amicizie)').all().map((column) => column.name));
  if (!friendshipColumns.has('status')) {
    db.exec("ALTER TABLE amicizie ADD COLUMN status TEXT NOT NULL DEFAULT 'pending'");
    db.exec("UPDATE amicizie SET status = 'accepted'");
  }

  db.exec('CREATE INDEX IF NOT EXISTS idx_amicizie_status ON amicizie(status)');
}

module.exports = { ensureSocialSchema };
