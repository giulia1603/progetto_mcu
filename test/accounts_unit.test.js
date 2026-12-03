const assert = require('node:assert/strict');
const { test } = require('node:test');
const Database = require('better-sqlite3');
const { ensureAccountsSchema, hashPassword, verifyPassword, hashToken } = require('../db/migrate_accounts');

test('migrazione account idempotente e watchlist legata agli account', () => {
  const db = new Database(':memory:'); db.exec('CREATE TABLE film (id INTEGER PRIMARY KEY)');
  ensureAccountsSchema(db); ensureAccountsSchema(db);
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((row) => row.name);
  assert.ok(tables.includes('users')); assert.ok(tables.includes('sessions')); assert.ok(tables.includes('personal_watchlist'));
  assert.ok(!tables.includes('watchlist')); db.close();
});

test('migrazione completa una tabella personale esistente senza eliminare righe', () => {
  const db = new Database(':memory:');
  db.exec('CREATE TABLE film (id INTEGER PRIMARY KEY); CREATE TABLE personal_watchlist (id INTEGER PRIMARY KEY, note TEXT); INSERT INTO personal_watchlist(note) VALUES (\'conservata\');');
  ensureAccountsSchema(db);
  const row = db.prepare('SELECT note, visto FROM personal_watchlist WHERE id = 1').get();
  assert.equal(row.note, 'conservata'); assert.equal(row.visto, 0); db.close();
});

test('account diversi possono associare lo stesso film a watchlist distinte', () => {
  const db = new Database(':memory:'); db.exec('PRAGMA foreign_keys=ON; CREATE TABLE film (id INTEGER PRIMARY KEY); INSERT INTO film VALUES (1);');
  ensureAccountsSchema(db);
  const user = db.prepare('INSERT INTO users (username,email,password_hash) VALUES (?,?,?)');
  const a = user.run('uno','uno@example.test','hash').lastInsertRowid; const b = user.run('due','due@example.test','hash').lastInsertRowid;
  const entry = db.prepare('INSERT INTO personal_watchlist (user_id,film_id) VALUES (?,?)'); entry.run(a,1); entry.run(b,1);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM personal_watchlist WHERE user_id=?').get(a).n, 1);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM personal_watchlist WHERE user_id=?').get(b).n, 1); db.close();
});

test('password usa hash scrypt con sale e confronto sicuro', () => {
  const first = hashPassword('una password robusta'); const second = hashPassword('una password robusta');
  assert.match(first, /^scrypt\$/); assert.notEqual(first, second);
  assert.equal(verifyPassword('una password robusta', first), true); assert.equal(verifyPassword('password errata', first), false);
  assert.equal(verifyPassword('password', 'dato non valido'), false);
});

test('token sessione memorizzato come hash SHA-256', () => {
  const token = 'ab'.repeat(32); assert.match(hashToken(token), /^[a-f0-9]{64}$/); assert.notEqual(hashToken(token), token);
});
