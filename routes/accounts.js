const express = require('express');
const db = require('../db/database');
const { hashPassword, verifyPassword } = require('../db/migrate_accounts');
const { AVATARS, DEFAULT_AVATAR, isAvatarKey } = require('../db/avatars');
const {
  clearSessionCookies,
  createSession,
  validCsrf
} = require('../middleware/account_session');

const router = express.Router();
const findUserByEmail = db.prepare('SELECT id, username, email, password_hash, avatar FROM users WHERE email = ? COLLATE NOCASE');
const findUserByUsername = db.prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE');
const createUser = db.prepare('INSERT INTO users (username, email, password_hash, avatar) VALUES (?, ?, ?, ?)');
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function redirectIfSignedIn(req, res, next) {
  if (req.currentUser) return res.redirect('/');
  next();
}

function renderForm(res, page, options = {}) {
  res.status(options.status || 200).render(page, {
    pagina: options.title,
    errore: options.error || null,
    username: options.username || '',
    email: options.email || '',
    avatars: AVATARS,
    avatarSelezionato: isAvatarKey(options.avatar) ? options.avatar : DEFAULT_AVATAR
  });
}

router.get('/register', redirectIfSignedIn, (req, res) => {
  renderForm(res, 'register', { title: 'Crea un account' });
});

router.post('/register', redirectIfSignedIn, (req, res) => {
  if (!validCsrf(req)) {
    return renderForm(res, 'register', { title: 'Crea un account', status: 403, error: 'La richiesta è scaduta. Ricarica la pagina e riprova.' });
  }

  const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const avatar = isAvatarKey(req.body.avatar) ? req.body.avatar : DEFAULT_AVATAR;
  const formValues = { username, email, avatar };

  if (!/^[A-Za-z0-9_-]{3,30}$/.test(username)) {
    return renderForm(res, 'register', { ...formValues, title: 'Crea un account', status: 400, error: 'Lo username deve contenere 3–30 caratteri: lettere, numeri, trattini o underscore.' });
  }
  if (email.length > 254 || !emailPattern.test(email)) {
    return renderForm(res, 'register', { ...formValues, title: 'Crea un account', status: 400, error: 'Inserisci un indirizzo email valido.' });
  }
  if (password.length < 10 || password.length > 128) {
    return renderForm(res, 'register', { ...formValues, title: 'Crea un account', status: 400, error: 'La password deve contenere da 10 a 128 caratteri.' });
  }
  if (findUserByUsername.get(username)) {
    return renderForm(res, 'register', { ...formValues, title: 'Crea un account', status: 409, error: 'Questo username è già in uso.' });
  }
  if (findUserByEmail.get(email)) {
    return renderForm(res, 'register', { ...formValues, title: 'Crea un account', status: 409, error: 'Esiste già un account con questa email.' });
  }

  try {
    const result = createUser.run(username, email, hashPassword(password), avatar);
    createSession(result.lastInsertRowid, res);
    return res.redirect(303, '/');
  } catch (error) {
    if (error && error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return renderForm(res, 'register', { ...formValues, title: 'Crea un account', status: 409, error: 'Username o email già in uso.' });
    }
    return res.status(500).render('404', {
      pagina: 'Errore del server',
      messaggio: 'Non è stato possibile creare l’account. Riprova più tardi.'
    });
  }
});

router.get('/login', redirectIfSignedIn, (req, res) => {
  renderForm(res, 'login', { title: 'Accedi' });
});

router.post('/login', redirectIfSignedIn, (req, res) => {
  if (!validCsrf(req)) {
    return renderForm(res, 'login', { title: 'Accedi', status: 403, error: 'La richiesta è scaduta. Ricarica la pagina e riprova.' });
  }

  const email = typeof req.body.email === 'string' ? req.body.email.trim() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const user = email.length <= 254 ? findUserByEmail.get(email) : null;
  if (!user || !verifyPassword(password, user.password_hash)) {
    return renderForm(res, 'login', {
      title: 'Accedi', status: 401,
      error: 'Email o password non corretti.', email
    });
  }

  createSession(user.id, res);
  return res.redirect(303, '/');
});

router.post('/logout', (req, res) => {
  if (!validCsrf(req)) {
    return res.status(403).render('404', {
      pagina: 'Richiesta non valida',
      messaggio: 'La richiesta è scaduta. Ricarica la pagina e riprova.'
    });
  }
  if (req.accountSession) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(req.accountSession.session_id);
  }
  clearSessionCookies(res);
  res.redirect(303, '/');
});

module.exports = router;
