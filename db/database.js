const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const applyTitleOrders = require('./apply_title_orders');
const ensureJournalSchema = require('./migrate_journal');
const { ensureAccountsSchema } = require('./migrate_accounts');

const dbPath = path.join(__dirname, 'mcu.db');
if (!fs.existsSync(dbPath)) {
  throw new Error("Database non trovato. Esegui prima 'npm run init-db' per crearlo e popolarlo.");
}
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
applyTitleOrders(db);
ensureJournalSchema(db);
ensureAccountsSchema(db);
module.exports = db;
