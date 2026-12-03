const fs = require('fs');
const path = require('path');
const db = require('../db/database');
const { DOODLES, doodleForTitle } = require('../db/doodles');
const { validCsrf } = require('../middleware/account_session');
const { buildRecommendations } = require('../db/recommendations');

const router = require('express').Router();
const SELECT_ENTRIES = `SELECT w.id, w.film_id, w.visto, w.voto, w.note, w.data_visione, COALESCE(NULLIF(w.doodle_svg, ''), f.doodle_svg) AS doodle, f.titolo, f.tipo, f.stato, f.data_uscita, p.nome AS fase_nome, p.ordine AS fase_ordine FROM personal_watchlist w JOIN film f ON f.id = w.film_id JOIN fasi p ON p.id = f.fase_id`;
const getEntries = db.prepare(`${SELECT_ENTRIES} WHERE w.user_id = ? ORDER BY (w.data_visione IS NULL OR w.data_visione = '') ASC, w.data_visione ASC, w.id ASC`);
const getEntry = db.prepare(`${SELECT_ENTRIES} WHERE w.user_id = ? AND w.id = ?`);
const getFilm = db.prepare('SELECT id, titolo, tipo, stato, doodle_svg FROM film WHERE id = ?');
const getFilmOptions = db.prepare('SELECT f.id, f.titolo, f.tipo, f.stato, p.nome AS fase_nome FROM film f JOIN fasi p ON p.id = f.fase_id ORDER BY p.ordine, (f.ordine_uscita IS NULL), f.ordine_uscita, f.titolo');
const insertEntry = db.prepare('INSERT INTO personal_watchlist (user_id, film_id, visto, voto, note, data_visione, doodle_svg, updated_at) VALUES (@user_id, @film_id, @visto, @voto, @note, @data_visione, @doodle_svg, CURRENT_TIMESTAMP)');
const updateEntry = db.prepare('UPDATE personal_watchlist SET film_id = @film_id, visto = @visto, voto = @voto, note = @note, data_visione = @data_visione, doodle_svg = @doodle_svg, updated_at = CURRENT_TIMESTAMP WHERE user_id = @user_id AND id = @id');
const updateEntryForFilm = db.prepare('UPDATE personal_watchlist SET visto = @visto, voto = @voto, note = @note, data_visione = @data_visione, doodle_svg = @doodle_svg, updated_at = CURRENT_TIMESTAMP WHERE user_id = @user_id AND film_id = @film_id');
const findEntryForFilm = db.prepare('SELECT id FROM personal_watchlist WHERE user_id = ? AND film_id = ? ORDER BY id LIMIT 1');
const deleteEntry = db.prepare('DELETE FROM personal_watchlist WHERE user_id = ? AND id = ?');
const getProgress = db.prepare('SELECT (SELECT COUNT(*) FROM film) AS totale, (SELECT COUNT(*) FROM personal_watchlist WHERE user_id = ? AND visto = 1) AS visti');
const saveNewEntry = db.transaction((data) => {
  if (findEntryForFilm.get(data.user_id, data.film_id)) updateEntryForFilm.run(data);
  else insertEntry.run(data);
});
const MESSAGGI = { salvato: 'Pagina salvata nel diario.', eliminato: 'Pagina eliminata dal diario.' };
const ERRORI = { titolo: 'Seleziona un titolo valido dal catalogo.', voto: 'Il voto deve essere compreso tra 1 e 5.', generico: 'Non è stato possibile completare l’operazione. Riprova.' };
function richiediLogin(req, res, next) { if (!req.currentUser) return res.redirect('/login'); next(); }
function formattaData(value) {
  if (!value) return 'Data non indicata';
  const [year, month, day] = value.split('-').map(Number);
  const months = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  return year && months[month - 1] ? `${day} ${months[month - 1]} ${year}` : value;
}
function todayISO() { const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function integer(value) { const result = Number.parseInt(value, 10); return Number.isInteger(result) ? result : null; }
function renderJournal(req, res) {
  const userId = req.currentUser.id;
  const entries = getEntries.all(userId).map((entry) => ({ ...entry, data_formattata: formattaData(entry.data_visione) }));
  const editingId = integer(req.query.modifica);
  const editing = editingId ? getEntry.get(userId, editingId) || null : null;
  const filmOptions = getFilmOptions.all();
  const requestedFilm = integer(req.query.film);
  const selectedFilm = editing ? editing.film_id : (requestedFilm && filmOptions.some((film) => film.id === requestedFilm) ? requestedFilm : null);
  let page = editing ? 1 : Math.max(1, integer(req.query.pagina) || 1);
  if (req.query.evidenzia !== undefined) { const index = entries.findIndex((entry) => String(entry.film_id) === String(req.query.evidenzia)); if (index >= 0) page = 1 + Math.ceil(index / 2); }
  const totalPages = entries.length <= 1 ? 1 : 1 + Math.ceil((entries.length - 1) / 2);
  page = Math.min(page, totalPages);
  const showForm = page === 1;
  const leftIndex = showForm ? -1 : page * 2 - 3;
  const rightIndex = showForm ? 0 : page * 2 - 2;
  const entryLeft = leftIndex >= 0 ? entries[leftIndex] || null : null;
  const entryRight = editing ? { ...editing, data_formattata: formattaData(editing.data_visione) } : entries[rightIndex] || null;
  const { totale, visti } = getProgress.get(userId);
  const aperto = req.query.aperto === '1' || req.query.film !== undefined || Boolean(editing) || req.query.stato !== undefined || req.query.errore !== undefined;
  res.render('journal', { pagina: 'La mia watchlist', bodyClass: 'page-journal', entries, entryLeft, entryRight, showForm, filmOptions, selectedFilm, editing, vistoIniziale: editing ? editing.visto === 1 : true, votoIniziale: editing && editing.voto ? editing.voto : 0, noteIniziali: editing && editing.note ? editing.note : '', dataIniziale: editing && editing.data_visione ? editing.data_visione : todayISO(), oggiFormattato: formattaData(todayISO()), page, totalPages, totale, visti: visti || 0, percentuale: totale > 0 ? Math.round(((visti || 0) / totale) * 100) : 0, aperto, messaggio: MESSAGGI[req.query.stato] || null, errore: ERRORI[req.query.errore] || null, doodleVuoto: DOODLES.clapper });
}
router.get('/journal', richiediLogin, renderJournal);
router.post('/journal/salva', richiediLogin, (req, res) => {
  if (!validCsrf(req)) return res.status(403).send('Token di sicurezza non valido. Ricarica la pagina e riprova.');
  const userId = req.currentUser.id;
  const entryId = integer(req.body.entry_id);
  const filmId = integer(req.body.film_id);
  const film = filmId ? getFilm.get(filmId) : null;
  const back = `/journal?aperto=1${entryId ? `&modifica=${entryId}` : ''}`;
  if (!film) return res.redirect(`${back}&errore=titolo`);
  const rawRating = typeof req.body.voto === 'string' ? req.body.voto.trim() : '';
  const rating = rawRating === '' ? null : Number(rawRating);
  if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5)) return res.redirect(`${back}&errore=voto`);
  let date = typeof req.body.data_visione === 'string' ? req.body.data_visione.trim() : '';
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) date = '';
  if (date) { const parsed = new Date(`${date}T00:00:00Z`); if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) date = ''; }
  const data = { user_id: userId, id: entryId, film_id: filmId, visto: req.body.visto === '1' || req.body.visto === 'on' ? 1 : 0, voto: rating, note: typeof req.body.note === 'string' ? req.body.note.trim().slice(0, 4000) || null : null, data_visione: date || null, doodle_svg: film.doodle_svg || doodleForTitle(film.titolo) };
  try {
    if (entryId) { if (!getEntry.get(userId, entryId)) return res.redirect(`${back}&errore=generico`); updateEntry.run(data); }
    else saveNewEntry(data);
  } catch (error) { console.error(error); return res.redirect(`${back}&errore=generico`); }
  if (req.body.source === 'recommendation') return res.redirect('/consigliati?aggiunto=1');
  res.redirect(`/journal?aperto=1&stato=salvato&evidenzia=${filmId}`);
});
router.post('/journal/elimina', richiediLogin, (req, res) => {
  if (!validCsrf(req)) return res.status(403).send('Token di sicurezza non valido. Ricarica la pagina e riprova.');
  const id = integer(req.body.entry_id); if (id) deleteEntry.run(req.currentUser.id, id);
  res.redirect('/journal?aperto=1&stato=eliminato');
});
router.get('/consigliati', richiediLogin, (req, res) => {
  const recommendations = buildRecommendations(db, req.currentUser.id, 6);
  const hasSeenTitles = db.prepare('SELECT 1 FROM personal_watchlist WHERE user_id = ? AND visto = 1 LIMIT 1').get(req.currentUser.id) !== undefined;
  res.render('recommendations', { pagina: 'Consigliati per te', recommendations, hasSeenTitles, aggiunto: req.query.aggiunto === '1' });
});
module.exports = router;
