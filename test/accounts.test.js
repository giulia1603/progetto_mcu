const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { after, before, test } = require('node:test');
const path = require('node:path');
const { once } = require('node:events');

const root = path.join(__dirname, '..');
const initialized = spawnSync(process.execPath, ['db/init_db.js'], { cwd: root, encoding: 'utf8' });
if (initialized.status !== 0) throw new Error(initialized.stderr || initialized.stdout || 'Impossibile inizializzare il database per i test.');
const db = require('../db/database');
const app = require('../app');
const server = app.listen(0);
let baseUrl;
let sequence = 0;
before(async () => { await once(server, 'listening'); baseUrl = `http://127.0.0.1:${server.address().port}`; });
after(async () => { await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); db.close(); });

function parseCookies(response, previous = {}) {
  const cookies = { ...previous };
  for (const cookie of response.headers.getSetCookie()) {
    const [pair] = cookie.split(';'); const separator = pair.indexOf('=');
    const name = pair.slice(0, separator); const value = pair.slice(separator + 1);
    if (value) cookies[name] = value; else delete cookies[name];
  }
  return cookies;
}
function cookieHeader(cookies) { return Object.entries(cookies).map(([name, value]) => `${name}=${value}`).join('; '); }
async function getCsrf(pathname, cookies = {}) {
  const response = await fetch(`${baseUrl}${pathname}`, { headers: { Cookie: cookieHeader(cookies) } });
  assert.equal(response.status, 200); const html = await response.text();
  const match = /name="csrf_token" value="([a-f0-9]+)"/.exec(html); assert.ok(match, 'token CSRF presente nel form');
  return { response, html, csrfToken: match[1], cookies: parseCookies(response, cookies) };
}
async function submit(pathname, data, cookies) {
  return fetch(`${baseUrl}${pathname}`, { method: 'POST', redirect: 'manual', headers: { Cookie: cookieHeader(cookies), 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(data) });
}
async function registerAccount() {
  sequence += 1;
  const username = `Tester_${Date.now()}_${sequence}`;
  const email = `tester-${Date.now()}-${sequence}@example.test`;
  const form = await getCsrf('/register');
  const response = await submit('/register', { csrf_token: form.csrfToken, username, email, password: 'Password-di-test-123!' }, form.cookies);
  assert.equal(response.status, 303);
  return { username, email, cookies: parseCookies(response, form.cookies) };
}

test('la migrazione runtime prepara lo schema senza cancellare i dati legacy', async () => {
  const columns = db.prepare('PRAGMA table_info(personal_watchlist)').all().map((column) => column.name);
  for (const name of ['user_id', 'film_id', 'visto', 'voto', 'note', 'data_visione']) assert.ok(columns.includes(name));
  assert.ok(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='journal'").get());
});

test('registrazione, sessione, logout e accesso con credenziali', async () => {
  const account = await registerAccount(); let cookies = account.cookies;
  assert.ok(cookies.mcu_session); assert.notEqual(cookies.mcu_session, cookies.mcu_csrf);
  let response = await fetch(`${baseUrl}/`, { headers: { Cookie: cookieHeader(cookies) } });
  assert.equal(response.status, 200); assert.match(await response.text(), new RegExp(`Ciao, ${account.username}`));
  const stored = db.prepare('SELECT password_hash FROM users WHERE email = ?').get(account.email);
  assert.ok(stored.password_hash.startsWith('scrypt$')); assert.notEqual(stored.password_hash, 'Password-di-test-123!');
  response = await submit('/logout', { csrf_token: cookies.mcu_csrf }, cookies); assert.equal(response.status, 303);
  cookies = parseCookies(response, cookies); assert.equal(cookies.mcu_session, undefined);
  const login = await getCsrf('/login', cookies);
  response = await submit('/login', { csrf_token: login.csrfToken, email: account.email, password: 'Password-di-test-123!' }, login.cookies);
  assert.equal(response.status, 303); cookies = parseCookies(response, login.cookies); assert.ok(cookies.mcu_session);
  response = await fetch(`${baseUrl}/`, { headers: { Cookie: cookieHeader(cookies) } }); assert.match(await response.text(), new RegExp(`Ciao, ${account.username}`));
});

test('errori di validazione, account duplicato e autenticazione non valida', async () => {
  const firstForm = await getCsrf('/register');
  let response = await submit('/register', { csrf_token: firstForm.csrfToken, username: 'no', email: 'email-non-valida', password: 'breve' }, firstForm.cookies);
  assert.equal(response.status, 400); assert.match(await response.text(), /username|email|password/i);
  const account = await registerAccount(); const duplicate = await getCsrf('/register');
  response = await submit('/register', { csrf_token: duplicate.csrfToken, username: account.username, email: `other-${account.email}`, password: 'Password-di-test-123!' }, duplicate.cookies);
  assert.equal(response.status, 409); assert.match(await response.text(), /username è già in uso/i);
  const login = await getCsrf('/login');
  response = await submit('/login', { csrf_token: login.csrfToken, email: account.email, password: 'password-errata' }, login.cookies);
  assert.equal(response.status, 401); assert.match(await response.text(), /Email o password non corretti/);
});

test('watchlist e consigli privati, isolati tra account e non accessibili dopo logout', async () => {
  let response = await fetch(`${baseUrl}/journal`, { redirect: 'manual' });
  assert.equal(response.status, 302); assert.equal(response.headers.get('location'), '/login');
  response = await fetch(`${baseUrl}/consigliati`, { redirect: 'manual' });
  assert.equal(response.status, 302); assert.equal(response.headers.get('location'), '/login');

  const first = await registerAccount();
  response = await fetch(`${baseUrl}/`, { headers: { Cookie: cookieHeader(first.cookies) } });
  let html = await response.text(); assert.match(html, /La mia watchlist/); assert.match(html, /Consigliati per te/);
  response = await fetch(`${baseUrl}/journal`, { headers: { Cookie: cookieHeader(first.cookies) } });
  assert.equal(response.status, 200); html = await response.text();
  const csrf = /name="csrf_token" value="([a-f0-9]+)"/.exec(html)[1];
  const film = db.prepare("SELECT id, titolo FROM film WHERE stato = 'uscito' ORDER BY id LIMIT 1").get();
  response = await submit('/journal/salva', { csrf_token: csrf, film_id: String(film.id), visto: '1', voto: '5', data_visione: '2026-01-02', note: 'nota privata test' }, first.cookies);
  assert.equal(response.status, 303);
  const firstUserId = db.prepare('SELECT id FROM users WHERE email = ?').get(first.email).id;
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM personal_watchlist WHERE user_id = ?').get(firstUserId).n, 1);

  response = await fetch(`${baseUrl}/consigliati`, { headers: { Cookie: cookieHeader(first.cookies) } });
  assert.equal(response.status, 200); html = await response.text();
  assert.match(html, /Affinità/);
  assert.doesNotMatch(html, new RegExp(`<h2[^>]*>${film.titolo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</h2>`));
  assert.doesNotMatch(html, /nota privata test/);

  const second = await registerAccount();
  response = await fetch(`${baseUrl}/journal`, { headers: { Cookie: cookieHeader(second.cookies) } });
  html = await response.text(); assert.match(html, /Il diario è ancora vuoto/); assert.doesNotMatch(html, /nota privata test/);
  const secondUserId = db.prepare('SELECT id FROM users WHERE email = ?').get(second.email).id;
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM personal_watchlist WHERE user_id = ?').get(secondUserId).n, 0);

  response = await submit('/logout', { csrf_token: first.cookies.mcu_csrf }, first.cookies);
  assert.equal(response.status, 303);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id = ?').get(firstUserId).n, 0, 'logout invalida la sessione lato server');
  const clearedCookies = parseCookies(response, first.cookies);
  for (const pathname of ['/journal', '/consigliati']) {
    response = await fetch(`${baseUrl}${pathname}`, { headers: { Cookie: cookieHeader(clearedCookies) }, redirect: 'manual' });
    assert.equal(response.status, 302); assert.equal(response.headers.get('location'), '/login');
    // Anche il token precedente resta revocato se il browser non applica subito Set-Cookie.
    response = await fetch(`${baseUrl}${pathname}`, { headers: { Cookie: cookieHeader(first.cookies) }, redirect: 'manual' });
    assert.equal(response.status, 302); assert.equal(response.headers.get('location'), '/login');
  }
});

test('le richieste POST senza token CSRF vengono rifiutate', async () => {
  const response = await submit('/login', { email: 'user@example.test', password: 'Password-di-test-123!' }, {}); assert.equal(response.status, 403);
});
