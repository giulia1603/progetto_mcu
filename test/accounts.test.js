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

before(async () => {
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  db.close();
});

function parseCookies(response, previous = {}) {
  const cookies = { ...previous };
  for (const cookie of response.headers.getSetCookie()) {
    const [pair] = cookie.split(';');
    const separator = pair.indexOf('=');
    const name = pair.slice(0, separator);
    const value = pair.slice(separator + 1);
    if (value) cookies[name] = value;
    else delete cookies[name];
  }
  return cookies;
}

function cookieHeader(cookies) {
  return Object.entries(cookies).map(([name, value]) => `${name}=${value}`).join('; ');
}

async function getCsrf(pathname, cookies = {}) {
  const response = await fetch(`${baseUrl}${pathname}`, { headers: { Cookie: cookieHeader(cookies) } });
  assert.equal(response.status, 200);
  const html = await response.text();
  const match = /name="csrf_token" value="([a-f0-9]+)"/.exec(html);
  assert.ok(match, 'token CSRF presente nel form');
  return { response, html, csrfToken: match[1], cookies: parseCookies(response, cookies) };
}

async function submit(pathname, data, cookies) {
  return fetch(`${baseUrl}${pathname}`, {
    method: 'POST',
    redirect: 'manual',
    headers: {
      Cookie: cookieHeader(cookies),
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams(data)
  });
}

test('registrazione, sessione, logout e accesso con credenziali', async () => {
  sequence += 1;
  const username = `Tester_${Date.now()}_${sequence}`;
  const email = `tester-${Date.now()}-${sequence}@example.test`;
  const password = 'Password-di-test-123!';
  const form = await getCsrf('/register');
  let response = await submit('/register', { csrf_token: form.csrfToken, username, email, password }, form.cookies);
  assert.equal(response.status, 303);
  let cookies = parseCookies(response, form.cookies);
  assert.ok(cookies.mcu_session);
  assert.notEqual(cookies.mcu_session, cookies.mcu_csrf);

  response = await fetch(`${baseUrl}/`, { headers: { Cookie: cookieHeader(cookies) } });
  assert.equal(response.status, 200);
  assert.match(await response.text(), new RegExp(`Ciao, ${username}`));

  const stored = db.prepare('SELECT password_hash FROM users WHERE email = ?').get(email);
  assert.ok(stored.password_hash.startsWith('scrypt$'));
  assert.notEqual(stored.password_hash, password);

  const csrfToken = cookies.mcu_csrf;
  response = await submit('/logout', { csrf_token: csrfToken }, cookies);
  assert.equal(response.status, 303);
  cookies = parseCookies(response, cookies);
  assert.equal(cookies.mcu_session, undefined);

  const login = await getCsrf('/login', cookies);
  response = await submit('/login', { csrf_token: login.csrfToken, email, password }, login.cookies);
  assert.equal(response.status, 303);
  cookies = parseCookies(response, login.cookies);
  assert.ok(cookies.mcu_session);

  response = await fetch(`${baseUrl}/`, { headers: { Cookie: cookieHeader(cookies) } });
  assert.match(await response.text(), new RegExp(`Ciao, ${username}`));
});

test('errori di validazione, account duplicato e autenticazione non valida', async () => {
  const firstForm = await getCsrf('/register');
  let response = await submit('/register', {
    csrf_token: firstForm.csrfToken,
    username: 'no', email: 'email-non-valida', password: 'breve'
  }, firstForm.cookies);
  assert.equal(response.status, 400);
  assert.match(await response.text(), /username|email|password/i);

  sequence += 1;
  const username = `Duplicate_${Date.now()}_${sequence}`;
  const email = `duplicate-${Date.now()}-${sequence}@example.test`;
  const validForm = await getCsrf('/register');
  response = await submit('/register', {
    csrf_token: validForm.csrfToken, username, email, password: 'Password-di-test-123!'
  }, validForm.cookies);
  assert.equal(response.status, 303);

  const duplicate = await getCsrf('/register');
  response = await submit('/register', {
    csrf_token: duplicate.csrfToken, username, email: `other-${email}`, password: 'Password-di-test-123!'
  }, duplicate.cookies);
  assert.equal(response.status, 409);
  assert.match(await response.text(), /username è già in uso/i);

  const login = await getCsrf('/login');
  response = await submit('/login', {
    csrf_token: login.csrfToken, email, password: 'password-errata'
  }, login.cookies);
  assert.equal(response.status, 401);
  assert.match(await response.text(), /Email o password non corretti/);
});

test('le richieste POST senza token CSRF vengono rifiutate', async () => {
  const response = await submit('/login', { email: 'user@example.test', password: 'Password-di-test-123!' }, {});
  assert.equal(response.status, 403);
});
