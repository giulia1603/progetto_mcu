const crypto = require('crypto');

/** Migrazione idempotente per account e dati personali collegati agli account. */
function ensureAccountsSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL COLLATE NOCASE UNIQUE,
      email TEXT NOT NULL COLLATE NOCASE UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      csrf_token TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);

    -- I record journal precedenti non avevano un proprietario: vengono conservati
    -- nella tabella legacy, senza attribuirli o renderli visibili agli account.
    CREATE TABLE IF NOT EXISTS personal_watchlist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      film_id INTEGER NOT NULL,
      visto INTEGER NOT NULL DEFAULT 0 CHECK (visto IN (0, 1)),
      voto INTEGER CHECK (voto IS NULL OR voto BETWEEN 1 AND 5),
      note TEXT,
      data_visione TEXT,
      doodle_svg TEXT,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (film_id) REFERENCES film(id) ON DELETE CASCADE,
      UNIQUE (user_id, film_id)
    );
  `);

  // Completa in-place eventuali versioni iniziali della tabella personale.
  // Le colonne aggiunte hanno valori compatibili con le righe già presenti.
  const watchlistColumns = new Set(db.prepare('PRAGMA table_info(personal_watchlist)').all().map((column) => column.name));
  const missingWatchlistColumns = [
    ['user_id', 'INTEGER REFERENCES users(id) ON DELETE CASCADE'],
    ['film_id', 'INTEGER REFERENCES film(id) ON DELETE CASCADE'],
    ['visto', 'INTEGER NOT NULL DEFAULT 0 CHECK (visto IN (0, 1))'],
    ['voto', 'INTEGER'],
    ['note', 'TEXT'],
    ['data_visione', 'TEXT'],
    ['doodle_svg', 'TEXT'],
    ['updated_at', 'TEXT']
  ];
  for (const [name, definition] of missingWatchlistColumns) {
    if (!watchlistColumns.has(name)) db.exec(`ALTER TABLE personal_watchlist ADD COLUMN ${name} ${definition}`);
  }
  db.exec("UPDATE personal_watchlist SET updated_at = CURRENT_TIMESTAMP WHERE updated_at IS NULL OR updated_at = ''");
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_personal_watchlist_user ON personal_watchlist(user_id);
    CREATE INDEX IF NOT EXISTS idx_personal_watchlist_film ON personal_watchlist(film_id);
  `);

  const sessionColumns = new Set(db.prepare('PRAGMA table_info(sessions)').all().map((column) => column.name));
  if (!sessionColumns.has('csrf_token')) {
    db.exec("ALTER TABLE sessions ADD COLUMN csrf_token TEXT NOT NULL DEFAULT ''");
  }
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(new Date().toISOString());
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${derived.toString('hex')}`;
}

function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false;
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt' || !/^[a-f0-9]{32}$/i.test(parts[1]) || !/^[a-f0-9]{128}$/i.test(parts[2])) return false;
  try {
    const expected = Buffer.from(parts[2], 'hex');
    const actual = crypto.scryptSync(password, Buffer.from(parts[1], 'hex'), 64);
    return crypto.timingSafeEqual(expected, actual);
  } catch (_) {
    return false;
  }
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

module.exports = { ensureAccountsSchema, hashPassword, verifyPassword, hashToken };
