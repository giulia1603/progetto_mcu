const crypto = require('crypto');
const db = require('../db/database');
const { hashToken } = require('../db/migrate_accounts');

const SESSION_COOKIE = 'mcu_session';
const CSRF_COOKIE = 'mcu_csrf';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const isProduction = process.env.NODE_ENV === 'production';

const selectSession = db.prepare(`
  SELECT sessions.id AS session_id, sessions.user_id, sessions.csrf_token,
    users.username, users.email, users.avatar
  FROM sessions JOIN users ON users.id = sessions.user_id
  WHERE sessions.token_hash = ? AND sessions.expires_at > ?
`);
const deleteSession = db.prepare('DELETE FROM sessions WHERE token_hash = ?');
const deleteExpiredSessions = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');
const insertSession = db.prepare(`
  INSERT INTO sessions (user_id, token_hash, csrf_token, expires_at)
  VALUES (?, ?, ?, ?)
`);

function cookieOptions(maxAge) {
  return {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    ...(maxAge === undefined ? {} : { maxAge })
  };
}

function readCookie(header, name) {
  if (!header) return null;
  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator < 0 || part.slice(0, separator).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(separator + 1).trim());
    } catch (_) {
      return null;
    }
  }
  return null;
}

function newToken() {
  return crypto.randomBytes(32).toString('hex');
}

function setCsrfCookie(res, token) {
  // Il token CSRF deve poter essere inviato nel form, ma non contiene credenziali.
  res.cookie(CSRF_COOKIE, token, {
    path: '/',
    httpOnly: false,
    sameSite: 'lax',
    secure: isProduction
  });
}

function createSession(userId, res) {
  const token = newToken();
  const csrfToken = newToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  insertSession.run(userId, hashToken(token), csrfToken, expiresAt);
  res.cookie(SESSION_COOKIE, token, cookieOptions(SESSION_TTL_MS));
  setCsrfCookie(res, csrfToken);
}

function clearSessionCookies(res) {
  res.clearCookie(SESSION_COOKIE, cookieOptions());
  res.clearCookie(CSRF_COOKIE, { path: '/', sameSite: 'lax', secure: isProduction });
}

function sessionMiddleware(req, res, next) {
  try {
    const now = new Date().toISOString();
    deleteExpiredSessions.run(now);
    const token = readCookie(req.headers.cookie, SESSION_COOKIE);
    const session = token && /^[a-f0-9]{64}$/i.test(token)
      ? selectSession.get(hashToken(token), now)
      : null;

    req.accountSession = session || null;
    req.currentUser = session
      ? { id: session.user_id, username: session.username, email: session.email, avatar: session.avatar || 'ironman' }
      : null;

    if (session) {
      req.csrfToken = session.csrf_token;
      setCsrfCookie(res, session.csrf_token);
    } else {
      req.csrfToken = readCookie(req.headers.cookie, CSRF_COOKIE);
      if (!req.csrfToken || !/^[a-f0-9]{64}$/i.test(req.csrfToken)) {
        req.csrfToken = newToken();
        setCsrfCookie(res, req.csrfToken);
      }
      if (token) {
        deleteSession.run(hashToken(token));
        clearSessionCookies(res);
        setCsrfCookie(res, req.csrfToken);
      }
    }

    res.locals.currentUser = req.currentUser;
    res.locals.csrfToken = req.csrfToken;
    next();
  } catch (error) {
    next(error);
  }
}

function validCsrf(req) {
  const submitted = typeof req.body.csrf_token === 'string' ? req.body.csrf_token : '';
  const expected = req.csrfToken || '';
  if (!submitted || !expected || submitted.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(submitted), Buffer.from(expected));
}

module.exports = {
  SESSION_TTL_MS,
  clearSessionCookies,
  createSession,
  hashToken,
  newToken,
  sessionMiddleware,
  validCsrf
};
