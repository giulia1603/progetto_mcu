const assert = require('node:assert/strict');
const { test } = require('node:test');
const Database = require('better-sqlite3');
const { ensureAccountsSchema, hashPassword, verifyPassword, hashToken } = require('../db/migrate_accounts');

test('migrazione account idempotente e limitata alle tabelle account/sessioni', () => {
  const db = new Database(':memory:');
  db.exec('CREATE TABLE film (id INTEGER PRIMARY KEY)');
  ensureAccountsSchema(db);
  ensureAccountsSchema(db);
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((row) => row.name);
  assert.ok(tables.includes('users'));
  assert.ok(tables.includes('sessions'));
  assert.ok(!tables.includes('watchlist'));
  db.close();
});

test('password usa hash scrypt con sale e confronto sicuro', () => {
  const first = hashPassword('una password robusta');
  const second = hashPassword('una password robusta');
  assert.match(first, /^scrypt\$/);
  assert.notEqual(first, second);
  assert.equal(verifyPassword('una password robusta', first), true);
  assert.equal(verifyPassword('password errata', first), false);
  assert.equal(verifyPassword('password', 'dato non valido'), false);
});

test('token sessione memorizzato come hash SHA-256', () => {
  const token = 'ab'.repeat(32);
  assert.match(hashToken(token), /^[a-f0-9]{64}$/);
  assert.notEqual(hashToken(token), token);
});
