const express = require('express');
const db = require('../db/database');
const { AVATARS, DEFAULT_AVATAR, isAvatarKey } = require('../db/avatars');
const { validCsrf } = require('../middleware/account_session');
const { buildPartyCandidates } = require('../db/party');

const router = express.Router();

const insertRequest = db.prepare("INSERT INTO amicizie (utente_id, amico_id, status) VALUES (?, ?, 'pending')");
const acceptRequest = db.prepare(`
  UPDATE amicizie
  SET status = 'accepted'
  WHERE utente_id = ? AND amico_id = ? AND status = 'pending'
`);
const upsertAccepted = db.prepare(`
  INSERT INTO amicizie (utente_id, amico_id, status)
  VALUES (?, ?, 'accepted')
  ON CONFLICT (utente_id, amico_id) DO UPDATE SET status = 'accepted'
`);
const acceptFriendship = db.transaction((senderId, receiverId) => {
  const result = acceptRequest.run(senderId, receiverId);
  if (result.changes === 0) return false;
  upsertAccepted.run(receiverId, senderId);
  return true;
});
const deletePendingRequest = db.prepare(`
  DELETE FROM amicizie
  WHERE utente_id = ? AND amico_id = ? AND status = 'pending'
`);
const removeFriendship = db.prepare(`
  DELETE FROM amicizie
  WHERE (utente_id = ? AND amico_id = ?) OR (utente_id = ? AND amico_id = ?)
`);
const getRelationship = db.prepare(`
  SELECT utente_id, amico_id, status
  FROM amicizie
  WHERE (utente_id = ? AND amico_id = ?) OR (utente_id = ? AND amico_id = ?)
`);
const getFriend = db.prepare('SELECT id, username, avatar FROM users WHERE id = ?');
const listFriends = db.prepare(`
  SELECT u.id, u.username, u.avatar
  FROM amicizie a JOIN users u ON u.id = a.amico_id
  WHERE a.utente_id = ? AND a.status = 'accepted'
  ORDER BY u.username COLLATE NOCASE
`);
const listFriendIds = db.prepare("SELECT amico_id FROM amicizie WHERE utente_id = ? AND status = 'accepted'");
const listReceivedRequests = db.prepare(`
  SELECT u.id, u.username, u.avatar, a.created_at
  FROM amicizie a JOIN users u ON u.id = a.utente_id
  WHERE a.amico_id = ? AND a.status = 'pending'
  ORDER BY a.created_at, u.username COLLATE NOCASE
`);
const listSentRequests = db.prepare(`
  SELECT u.id, u.username, u.avatar, a.created_at
  FROM amicizie a JOIN users u ON u.id = a.amico_id
  WHERE a.utente_id = ? AND a.status = 'pending'
  ORDER BY a.created_at, u.username COLLATE NOCASE
`);
const countSeen = db.prepare('SELECT COUNT(*) AS n FROM personal_watchlist WHERE user_id = ? AND visto = 1');
const countFilms = db.prepare('SELECT COUNT(*) AS n FROM film');
const countOtherUsers = db.prepare('SELECT COUNT(*) AS n FROM users WHERE id <> ?');
const updateAvatar = db.prepare('UPDATE users SET avatar = ? WHERE id = ?');

// Tabella reale: users - colonne reali: id, username, email, avatar.
// La ricerca esclude sempre l'utente corrente e chi è già amico (status
// accettato). Le richieste pendenti restano visibili per mostrare lo stato.
const listAvailableUsers = db.prepare(`
  SELECT u.id, u.username, u.avatar
  FROM users u
  WHERE u.id <> ?
    AND NOT EXISTS (
      SELECT 1 FROM amicizie a
      WHERE a.status = 'accepted'
        AND ((a.utente_id = ? AND a.amico_id = u.id) OR (a.utente_id = u.id AND a.amico_id = ?))
    )
  ORDER BY u.username COLLATE NOCASE
`);
const searchAvailableUsers = db.prepare(`
  SELECT u.id, u.username, u.avatar
  FROM users u
  WHERE u.id <> ?
    AND NOT EXISTS (
      SELECT 1 FROM amicizie a
      WHERE a.status = 'accepted'
        AND ((a.utente_id = ? AND a.amico_id = u.id) OR (a.utente_id = u.id AND a.amico_id = ?))
    )
    AND (
      TRIM(LOWER(u.username)) LIKE LOWER(?) ESCAPE '\\'
      OR TRIM(LOWER(u.email)) LIKE LOWER(?) ESCAPE '\\'
    )
  ORDER BY u.username COLLATE NOCASE
`);

const MESSAGGI = {
  richiesta: 'Richiesta di amicizia inviata!',
  accettata: 'Richiesta accettata: ora fate parte della stessa cerchia.',
  rifiutata: 'Richiesta di amicizia rifiutata.',
  rimosso: 'Amico rimosso dalla tua cerchia.',
  gia: 'Siete già amici.',
  pendente: 'Hai già una richiesta in attesa con questo utente.',
  profilo: 'Avatar aggiornato.'
};
const ERRORI = {
  utente: 'Utente non trovato.',
  te: 'Non puoi aggiungere te stesso.',
  richiesta: 'Richiesta non trovata o già gestita.',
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
  if (!term) return listAvailableUsers.all(userId, userId, userId);
  const pattern = likePattern(term);
  return searchAvailableUsers.all(userId, userId, userId, pattern, pattern);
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

/* Avengers Tower (rotta /amici) ------------------------------- */

router.get('/amici', richiediLogin, (req, res) => {
  const friends = listFriends.all(req.currentUser.id);
  const people = peopleWithProgress(req.currentUser, friends);
  const cerca = normalizeSearchTerm(req.query.cerca);
  const disponibili = listAvailableUsers.all(req.currentUser.id, req.currentUser.id, req.currentUser.id);
  const risultati = cerca ? searchUsers(req.currentUser.id, cerca) : disponibili;
  res.render('amici', {
    pagina: 'Avengers Tower',
    bodyClass: 'page-social',
    people,
    risultati,
    disponibili,
    richiesteRicevute: listReceivedRequests.all(req.currentUser.id),
    richiesteInviate: listSentRequests.all(req.currentUser.id),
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

  const relationships = getRelationship.all(req.currentUser.id, friendId, req.currentUser.id, friendId);
  if (relationships.some((row) => row.status === 'accepted')) {
    return res.redirect(`${back}stato=gia`);
  }
  if (relationships.some((row) => row.status === 'pending')) {
    return res.redirect(`${back}stato=pendente`);
  }

  insertRequest.run(req.currentUser.id, friendId);
  return res.redirect(`${back}stato=richiesta`);
});

router.post('/amici/accetta', richiediLogin, (req, res) => {
  if (!validCsrf(req)) {
    return res.status(403).send('Token di sicurezza non valido. Ricarica la pagina e riprova.');
  }
  const senderId = integer(req.body.amico_id);
  const accepted = senderId ? acceptFriendship(senderId, req.currentUser.id) : false;
  return res.redirect(accepted ? '/amici?stato=accettata' : '/amici?errore=richiesta');
});

router.post('/amici/rifiuta', richiediLogin, (req, res) => {
  if (!validCsrf(req)) {
    return res.status(403).send('Token di sicurezza non valido. Ricarica la pagina e riprova.');
  }
  const senderId = integer(req.body.amico_id);
  const removed = senderId ? deletePendingRequest.run(senderId, req.currentUser.id).changes : 0;
  return res.redirect(removed ? '/amici?stato=rifiutata' : '/amici?errore=richiesta');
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
