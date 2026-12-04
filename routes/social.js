const express = require('express');
const db = require('../db/database');
const { AVATARS, DEFAULT_AVATAR, isAvatarKey } = require('../db/avatars');
const { validCsrf } = require('../middleware/account_session');
const { buildPartyCandidates } = require('../db/party');

const router = express.Router();

const insertFriendship = db.prepare('INSERT OR IGNORE INTO amicizie (utente_id, amico_id) VALUES (?, ?)');
const addFriendship = db.transaction((userId, friendId) => {
  insertFriendship.run(userId, friendId);
  insertFriendship.run(friendId, userId);
});
const removeFriendship = db.prepare(`
  DELETE FROM amicizie
  WHERE (utente_id = ? AND amico_id = ?) OR (utente_id = ? AND amico_id = ?)
`);
const getFriend = db.prepare('SELECT id, username, avatar FROM users WHERE id = ?');
const listFriends = db.prepare(`
  SELECT u.id, u.username, u.avatar
  FROM amicizie a JOIN users u ON u.id = a.amico_id
  WHERE a.utente_id = ?
  ORDER BY u.username COLLATE NOCASE
`);
const listFriendIds = db.prepare('SELECT amico_id FROM amicizie WHERE utente_id = ?');
const countSeen = db.prepare('SELECT COUNT(*) AS n FROM personal_watchlist WHERE user_id = ? AND visto = 1');
const countFilms = db.prepare('SELECT COUNT(*) AS n FROM film');
const countOtherUsers = db.prepare('SELECT COUNT(*) AS n FROM users WHERE id <> ?');
const updateAvatar = db.prepare('UPDATE users SET avatar = ? WHERE id = ?');

// Tabella reale: users - colonne reali: id, username, email, avatar.
// La lista "Utenti registrati" esclude sempre l'utente corrente e chi è già amico.
const listAvailableUsers = db.prepare(`
  SELECT u.id, u.username, u.avatar
  FROM users u
  WHERE u.id <> ?
    AND NOT EXISTS (
      SELECT 1 FROM amicizie a
      WHERE a.utente_id = ? AND a.amico_id = u.id
    )
  ORDER BY u.username COLLATE NOCASE
`);
const searchAvailableUsers = db.prepare(`
  SELECT u.id, u.username, u.avatar
  FROM users u
  WHERE u.id <> ?
    AND NOT EXISTS (
      SELECT 1 FROM amicizie a
      WHERE a.utente_id = ? AND a.amico_id = u.id
    )
    AND (
      TRIM(LOWER(u.username)) LIKE LOWER(?) ESCAPE '\\'
      OR TRIM(LOWER(u.email)) LIKE LOWER(?) ESCAPE '\\'
    )
  ORDER BY u.username COLLATE NOCASE
`);

const MESSAGGI = {
  aggiunto: 'Amico aggiunto alla tua cerchia: ora potete confrontare i progressi.',
  rimosso: 'Amico rimosso dalla tua cerchia.',
  gia: 'Siete già amici.',
  profilo: 'Avatar aggiornato.'
};
const ERRORI = {
  utente: 'Utente non trovato.',
  te: 'Non puoi aggiungere te stesso.',
  avatar: 'Scegli uno degli avatar disponibili.',
  generico: 'Non è stato possibile completare l’operazione. Riprova.'
};

function richiediLogin(req, res, next) {
  if (!req.currentUser) return res.redirect('/login');
  next();
}

function integer(value) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) ? parsed : null;
}

function percentuale(visti, totale) {
  return totale > 0 ? Math.round((visti / totale) * 100) : 0;
}

function peopleWithProgress(currentUser, friends) {
  const totale = countFilms.get().n;
  const people = [
    { id: currentUser.id, username: currentUser.username, avatar: currentUser.avatar || DEFAULT_AVATAR, isMe: true },
    ...friends.map((friend) => ({ id: friend.id, username: friend.username, avatar: friend.avatar || DEFAULT_AVATAR, isMe: false }))
  ].map((person) => {
    const visti = countSeen.get(person.id).n;
    return { ...person, visti, totale, percentuale: percentuale(visti, totale) };
  });
  const max = people.reduce((best, person) => Math.max(best, person.percentuale), 0);
  for (const person of people) person.leader = max > 0 && person.percentuale === max;
  return people;
}

function normalizeSearchTerm(query) {
  return typeof query === 'string' ? query.trim().slice(0, 40) : '';
}

function likePattern(term) {
  // % e _ sono wildcard SQL: qui vanno cercati come caratteri letterali.
  return `%${term.replace(/[\\%_]/g, (character) => `\\${character}`).toLowerCase()}%`;
}

function searchUsers(userId, query) {
  const term = normalizeSearchTerm(query);
  if (!term) return listAvailableUsers.all(userId, userId);
  const pattern = likePattern(term);
  return searchAvailableUsers.all(userId, userId, pattern, pattern);
}

/* Profilo ------------------------------------------------------- */

router.get('/profilo', richiediLogin, (req, res) => {
  const totale = countFilms.get().n;
  const visti = countSeen.get(req.currentUser.id).n;
  res.render('profilo', {
    pagina: 'Il tuo profilo',
    bodyClass: 'page-social',
    avatars: AVATARS,
    avatarSelezionato: req.currentUser.avatar || DEFAULT_AVATAR,
    visti,
    totale,
    percentuale: percentuale(visti, totale),
    stato: MESSAGGI[req.query.stato] || null,
    errore: ERRORI[req.query.errore] || null
  });
});

router.post('/profilo/avatar', richiediLogin, (req, res) => {
  if (!validCsrf(req)) {
    return res.status(403).send('Token di sicurezza non valido. Ricarica la pagina e riprova.');
  }
  if (!isAvatarKey(req.body.avatar)) return res.redirect('/profilo?errore=avatar');
  updateAvatar.run(req.body.avatar, req.currentUser.id);
  return res.redirect('/profilo?stato=profilo');
});

/* Amici --------------------------------------------------------- */

router.get('/amici', richiediLogin, (req, res) => {
  const friends = listFriends.all(req.currentUser.id);
  const people = peopleWithProgress(req.currentUser, friends);
  const cerca = normalizeSearchTerm(req.query.cerca);
  const disponibili = listAvailableUsers.all(req.currentUser.id, req.currentUser.id);
  const risultati = cerca ? searchUsers(req.currentUser.id, cerca) : disponibili;
  res.render('amici', {
    pagina: 'Amici & Serata MCU',
    bodyClass: 'page-social',
    people,
    risultati,
    disponibili,
    cerca,
    altriAccount: countOtherUsers.get(req.currentUser.id).n,
    utentiDisponibili: disponibili.length,
    ricercaSenzaEsiti: Boolean(cerca) && risultati.length === 0,
    stato: MESSAGGI[req.query.stato] || null,
    errore: ERRORI[req.query.errore] || null
  });
});

router.post('/amici/aggiungi', richiediLogin, (req, res) => {
  if (!validCsrf(req)) {
    return res.status(403).send('Token di sicurezza non valido. Ricarica la pagina e riprova.');
  }
  const friendId = integer(req.body.amico_id);
  const back = `/amici${typeof req.body.cerca === 'string' && req.body.cerca.trim() ? `?cerca=${encodeURIComponent(req.body.cerca.trim().slice(0, 40))}&` : '?'}`;
  if (!friendId) return res.redirect(`${back}errore=utente`);
  if (friendId === req.currentUser.id) return res.redirect(`${back}errore=te`);
  if (!getFriend.get(friendId)) return res.redirect(`${back}errore=utente`);
  if (listFriendIds.all(req.currentUser.id).some((row) => row.amico_id === friendId)) {
    return res.redirect(`${back}stato=gia`);
  }
  addFriendship(req.currentUser.id, friendId);
  return res.redirect(`${back}stato=aggiunto`);
});

router.post('/amici/rimuovi', richiediLogin, (req, res) => {
  if (!validCsrf(req)) {
    return res.status(403).send('Token di sicurezza non valido. Ricarica la pagina e riprova.');
  }
  const friendId = integer(req.body.amico_id);
  if (friendId) removeFriendship.run(req.currentUser.id, friendId, req.currentUser.id, friendId);
  return res.redirect('/amici?stato=rimosso');
});

/* Party Shuffle: incrocio SQL dei diari dei partecipanti ---- */

router.post('/amici/party-shuffle', richiediLogin, (req, res) => {
  if (!validCsrf(req)) return res.status(403).json({ ok: false, error: 'csrf' });

  const friendIds = new Set(listFriendIds.all(req.currentUser.id).map((row) => row.amico_id));
  const allowed = new Set([req.currentUser.id, ...friendIds]);
  const partecipanti = [...new Set(String(req.body.partecipanti || '')
    .split(',')
    .map((value) => integer(value))
    .filter((id) => id && allowed.has(id)))];
  if (!partecipanti.includes(req.currentUser.id)) partecipanti.unshift(req.currentUser.id);

  const result = buildPartyCandidates(db, partecipanti, 24);
  res.set('Cache-Control', 'no-store');
  return res.json({
    ok: true,
    partecipanti,
    totale: result.eligible,
    candidati: result.candidates,
    preferenze: result.hasPreferences
  });
});

module.exports = router;
