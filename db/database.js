const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const applyTitleOrders = require('./apply_title_orders');
const ensureJournalSchema = require('./migrate_journal');
const { ensureAccountsSchema } = require('./migrate_accounts');

const dbPath = path.join(__dirname, 'mcu.db');

// Evita di creare un database vuoto se init_db non è ancora stato eseguito.
if (!fs.existsSync(dbPath)) {
  throw new Error("Database non trovato. Esegui prima 'npm run init-db' per crearlo e popolarlo.");
}

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Aggiornamenti idempotenti: preservano titoli, copertine e dati del diario.
applyTitleOrders(db);
ensureJournalSchema(db);
ensureAccountsSchema(db);

module.exports = db;
