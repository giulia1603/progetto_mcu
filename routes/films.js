const express = require('express');
const fs = require('fs');
const path = require('path');
const db = require('../db/database');
const { DOODLES, doodleForTitle } = require('../db/doodles');
const watchData = require('../data/title_watch_data.json');

const router = express.Router();
const COPERTINE_DIR = path.join(__dirname, '..', 'copertine');
const ORDINI_AMMESSI = ['uscita', 'cronologico'];
const ALIAS_LOGHI = { 'Amazon Prime Video': 'Amazon Video' };
const loghiPiattaforme = Object.values(watchData.titles).reduce((loghi, titolo) => {
  for (const piattaforma of titolo.platforms || []) {
    if (piattaforma.logoUrl && !loghi[piattaforma.name]) {
      loghi[piattaforma.name] = piattaforma.logoUrl;
    }
  }
  return loghi;
}, {});

const MESI = [
  'gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno',
  'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'
];

function formattaData(iso) {
  if (!iso) return 'Non disponibile';
  const parti = iso.split('-').map(Number);
  const [anno, mese, giorno] = parti;
  if (parti.length !== 3 || !anno || !mese || !giorno || !MESI[mese - 1]) return iso;
  return `${giorno} ${MESI[mese - 1]} ${anno}`;
}

function formattaPrezzo(prezzo) {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(prezzo);
}

function sagaPerFase(ordine) {
  return ordine <= 3 ? "Saga dell'Infinito" : 'Saga del Multiverso';
}

function arricchisci(riga) {
  return {
    ...riga,
    copertina: fs.existsSync(path.join(COPERTINE_DIR, riga.nome_file_copertina || '')),
    data_uscita_formattata: formattaData(riga.data_uscita)
  };
}

const SELECT_BASE = `
  SELECT f.id, f.titolo, f.tipo, f.anno_uscita, f.data_uscita, f.sintesi,
    f.regista, f.stato, f.nome_file_copertina, f.fase_id,
    f.ordine_uscita, f.ordine_cronologico,
    p.nome AS fase_nome, p.ordine AS fase_ordine
  FROM film f
  JOIN fasi p ON p.id = f.fase_id
`;

const queryPerUscita = db.prepare(`
  ${SELECT_BASE}
  ORDER BY p.ordine ASC, (f.ordine_uscita IS NULL) ASC,
    f.ordine_uscita ASC, f.data_uscita ASC, f.id ASC
`);
const queryPerCronologia = db.prepare(`
  ${SELECT_BASE}
  ORDER BY (f.ordine_cronologico IS NULL) ASC,
    f.ordine_cronologico ASC, f.data_uscita ASC, f.id ASC
`);
const queryProssime = db.prepare(`
  ${SELECT_BASE}
  WHERE f.stato = 'prossima_uscita'
  ORDER BY f.data_uscita ASC
`);
const queryFasi = db.prepare('SELECT id, nome, ordine FROM fasi ORDER BY ordine ASC');
const queryFilmPerId = db.prepare(`${SELECT_BASE} WHERE f.id = ?`);

const SELECT_JOURNAL = `
  SELECT j.id, j.film_id, j.visto, j.voto, j.note, j.data_visione,
    COALESCE(NULLIF(j.doodle_svg, ''), f.doodle_svg) AS doodle,
    f.titolo, f.tipo, f.stato, f.data_uscita,
    p.nome AS fase_nome, p.ordine AS fase_ordine
  FROM journal j
  JOIN film f ON f.id = j.film_id
  JOIN fasi p ON p.id = f.fase_id
`;
const queryJournalEntries = db.prepare(`
  ${SELECT_JOURNAL}
  ORDER BY (j.data_visione IS NULL OR j.data_visione = '') ASC,
    j.data_visione ASC, j.id ASC
`);
const queryJournalEntryById = db.prepare(`${SELECT_JOURNAL} WHERE j.id = ?`);
const queryWatchlistByFilm = db.prepare(`
  SELECT id, film_id, visto, voto, note, data_visione
  FROM personal_watchlist
  WHERE user_id = ? AND film_id = ?
  ORDER BY id
  LIMIT 1
`);
const queryFilmOptions = db.prepare(`
  SELECT f.id, f.titolo, f.tipo, f.stato, p.nome AS fase_nome
  FROM film f
  JOIN fasi p ON p.id = f.fase_id
  ORDER BY p.ordine ASC, (f.ordine_uscita IS NULL) ASC,
    f.ordine_uscita ASC, f.titolo ASC
`);
const queryTotaleTitoli = db.prepare('SELECT COUNT(*) AS totale FROM film');
const queryVisti = db.prepare('SELECT COUNT(*) AS visti FROM journal WHERE visto = 1');
const insertJournal = db.prepare(`
  INSERT INTO journal (film_id, visto, voto, note, data_visione, doodle_svg)
  VALUES (@film_id, @visto, @voto, @note, @data_visione, @doodle_svg)
  ON CONFLICT(film_id) DO UPDATE SET
    visto = excluded.visto,
    voto = excluded.voto,
    note = excluded.note,
    data_visione = excluded.data_visione,
    doodle_svg = excluded.doodle_svg
`);
const updateJournal = db.prepare(`
  UPDATE journal
  SET film_id = @film_id, visto = @visto, voto = @voto, note = @note,
    data_visione = @data_visione, doodle_svg = @doodle_svg
  WHERE id = @id
`);
const deleteJournal = db.prepare('DELETE FROM journal WHERE id = ?');

const MESSAGGI = {
  salvato: 'Pagina salvata nel diario.',
  aggiornato: 'Pagina aggiornata nel diario.',
  eliminato: 'Pagina eliminata dal diario.'
};
const ERRORI = {
  titolo: 'Seleziona un titolo valido dal catalogo.',
  voto: 'Il voto deve essere compreso tra 1 e 5.',
  duplicato: 'Esiste già una pagina per questo titolo.',
  generico: 'Non è stato possibile completare l’operazione. Riprova.'
};

function oggiISO() {
  const adesso = new Date();
  const locale = new Date(adesso.getTime() - adesso.getTimezoneOffset() * 60000);
  return locale.toISOString().slice(0, 10);
}

function numeroIntero(valore) {
  const numero = Number.parseInt(valore, 10);
  return Number.isInteger(numero) ? numero : null;
}

function paginaDelFilm(filmId) {
  const entries = queryJournalEntries.all();
  const index = entries.findIndex((entry) => entry.film_id === filmId);
  // La prima coppia ospita il modulo e il primo film; dalle successive si
  // alternano due film per apertura.
  return index >= 0 ? 1 + Math.ceil(index / 2) : 1;
}

router.get('/journal', (req, res) => {
  const entries = queryJournalEntries.all().map((entry) => ({
    ...entry,
    data_formattata: entry.data_visione ? formattaData(entry.data_visione) : 'Data non indicata'
  }));
  const modificaId = numeroIntero(req.query.modifica);
  const editing = modificaId ? queryJournalEntryById.get(modificaId) || null : null;

  const filmOptions = queryFilmOptions.all();
  const filmRichiesto = numeroIntero(req.query.film);
  const preselected = filmRichiesto && filmOptions.some((film) => film.id === filmRichiesto)
    ? filmRichiesto
    : null;

  let page = numeroIntero(req.query.pagina) || 1;
  // Il modulo vive solo sulla prima coppia: in modifica si torna lì.
  if (editing) page = 1;
  if (req.query.evidenzia !== undefined) {
    const index = entries.findIndex((entry) => String(entry.film_id) === String(req.query.evidenzia));
    if (index >= 0) page = 1 + Math.ceil(index / 2);
  }

  // Coppia 1: modulo + primo film. Coppie successive: due film affiancati.
  const totalPages = entries.length <= 1 ? 1 : 1 + Math.ceil((entries.length - 1) / 2);
  page = Math.min(Math.max(page, 1), totalPages);

  const showForm = page === 1;
  const leftIndex = showForm ? -1 : page * 2 - 3;
  const rightIndex = showForm ? 0 : page * 2 - 2;
  const entryLeft = leftIndex >= 0 ? entries[leftIndex] || null : null;
  const entryRight = editing
    ? { ...editing, data_formattata: editing.data_visione ? formattaData(editing.data_visione) : 'Data non indicata' }
    : (entries[rightIndex] || null);

  const totale = queryTotaleTitoli.get().totale;
  const visti = queryVisti.get().visti;
  const percentuale = totale > 0 ? Math.round((visti / totale) * 100) : 0;

  const aperto = req.query.aperto === '1'
    || req.query.film !== undefined
    || Boolean(editing)
    || req.query.stato !== undefined
    || req.query.errore !== undefined;

  const selectedFilm = editing ? editing.film_id : preselected;
  const votoIniziale = editing && editing.voto ? editing.voto : 0;

  res.render('journal', {
    pagina: 'La mia watchlist',
    bodyClass: 'page-journal',
    entries,
    entryLeft,
    entryRight,
    showForm,
    filmOptions,
    selectedFilm,
    editing,
    vistoIniziale: editing ? editing.visto === 1 : true,
    votoIniziale,
    noteIniziali: editing && editing.note ? editing.note : '',
    dataIniziale: editing && editing.data_visione ? editing.data_visione : oggiISO(),
    oggiFormattato: formattaData(oggiISO()),
    page,
    totalPages,
    totale,
    visti,
    percentuale,
    aperto,
    messaggio: MESSAGGI[req.query.stato] || null,
    errore: ERRORI[req.query.errore] || null,
    doodleVuoto: DOODLES.clapper
  });
});

router.post('/journal/salva', (req, res) => {
  const entryId = numeroIntero(req.body.entry_id);
  const filmId = numeroIntero(req.body.film_id);
  const film = filmId ? queryFilmPerId.get(filmId) : null;
  const ritorno = `/journal?aperto=1${entryId ? `&modifica=${entryId}` : ''}`;

  if (!film) return res.redirect(`${ritorno}&errore=titolo`);

  const votoGrezzo = typeof req.body.voto === 'string' ? req.body.voto.trim() : '';
  const voto = votoGrezzo === '' ? null : Number(votoGrezzo);
  if (voto !== null && (!Number.isInteger(voto) || voto < 1 || voto > 5)) {
    return res.redirect(`${ritorno}&errore=voto`);
  }

  let dataVisione = typeof req.body.data_visione === 'string' ? req.body.data_visione.trim() : '';
  if (dataVisione) {
    const parti = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dataVisione);
    const data = parti ? new Date(Date.UTC(Number(parti[1]), Number(parti[2]) - 1, Number(parti[3]))) : null;
    const valida = data
      && data.getUTCFullYear() === Number(parti[1])
      && data.getUTCMonth() === Number(parti[2]) - 1
      && data.getUTCDate() === Number(parti[3]);
    if (!valida) dataVisione = '';
  }
  if (!dataVisione) dataVisione = null;

  const note = typeof req.body.note === 'string' ? req.body.note.trim().slice(0, 4000) : '';
  const visto = req.body.visto === '1' || req.body.visto === 'on' ? 1 : 0;

  const dati = {
    film_id: filmId,
    visto,
    voto,
    note: note || null,
    data_visione: dataVisione,
    doodle_svg: film.doodle_svg || doodleForTitle(film.titolo)
  };

  try {
    if (entryId) {
      const esistente = queryJournalEntryById.get(entryId);
      if (!esistente) return res.redirect('/journal?aperto=1&errore=generico');
      updateJournal.run({ ...dati, id: entryId });
    } else {
      insertJournal.run(dati);
    }
  } catch (err) {
    if (err && err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.redirect(`${ritorno}&errore=duplicato`);
    }
    console.error(err);
    return res.redirect(`${ritorno}&errore=generico`);
  }

  const page = paginaDelFilm(filmId);
  res.redirect(`/journal?aperto=1&stato=salvato&evidenzia=${filmId}&pagina=${page}`);
});

router.post('/journal/elimina', (req, res) => {
  const entryId = numeroIntero(req.body.entry_id);
  if (entryId) deleteJournal.run(entryId);
  res.redirect('/journal?aperto=1&stato=eliminato');
});

router.get('/', (req, res) => {
  const ordine = ORDINI_AMMESSI.includes(req.query.ordine) ? req.query.ordine : 'uscita';
  const tutti = (ordine === 'cronologico' ? queryPerCronologia : queryPerUscita).all().map(arricchisci);
  const prossime = queryProssime.all().map(arricchisci);
  const fasi = queryFasi.all().map((fase) => ({
    ...fase,
    saga: sagaPerFase(fase.ordine),
    film: tutti.filter((film) => film.fase_id === fase.id)
  }));

  res.render('home', {
    pagina: 'Tutti i titoli',
    fasi,
    tutti,
    prossime,
    ordine
  });
});

router.get('/prossime-uscite', (req, res) => {
  const prossime = queryProssime.all().map(arricchisci);
  res.render('prossime-uscite', { pagina: 'Prossime uscite', prossime });
});

router.get('/titoli-propedeutici', (req, res) => {
  const titolo = typeof req.query.titolo === 'string' ? req.query.titolo.trim() : '';
  const daProssimeUscite = req.query.da === 'prossime-uscite';
  res.render('propedeutici', {
    pagina: 'Titoli propedeutici',
    titolo,
    returnUrl: daProssimeUscite ? '/prossime-uscite' : '/',
    returnLabel: daProssimeUscite ? 'Torna alle prossime uscite' : 'Torna a tutti i titoli'
  });
});

router.get('/film/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(404).render('404', {
      pagina: 'Titolo non trovato',
      messaggio: 'Il titolo che stai cercando non esiste o è stato rimosso.'
    });
  }

  const riga = queryFilmPerId.get(id);
  if (!riga) {
    return res.status(404).render('404', {
      pagina: 'Titolo non trovato',
      messaggio: 'Il titolo che stai cercando non esiste o è stato rimosso.'
    });
  }

  const datiVisione = watchData.titles[riga.titolo] || {};
  const piattaforme = (datiVisione.platforms || []).map((piattaforma) => {
    const offerta = piattaforma.offers.subscription || piattaforma.offers.rent || piattaforma.offers.buy;
    return {
      ...piattaforma,
      logoUrl: piattaforma.logoUrl ||
        loghiPiattaforme[ALIAS_LOGHI[piattaforma.name] || piattaforma.name] ||
        null,
      url: (offerta && offerta.url) || datiVisione.justWatchUrl
    };
  });

  // Dati personali solo per l'utente autenticato: nessuna riga condivisa o
  // residuo della vecchia tabella journal può finire nella scheda pubblica.
  const voceDiario = req.currentUser
    ? queryWatchlistByFilm.get(req.currentUser.id, id) || null
    : null;
  const visto = Boolean(voceDiario && voceDiario.visto === 1);

  res.render('film', {
    pagina: riga.titolo,
    film: {
      ...arricchisci(riga),
      imdbRating: datiVisione.imdbRating ?? null,
      imdbVotesLabel: datiVisione.imdbVotesLabel ?? null,
      imdbUrl: `https://www.imdb.com/find/?q=${encodeURIComponent(riga.titolo)}`,
      justWatchUrl: datiVisione.justWatchUrl ?? null,
      piattaforme
    },
    saga: sagaPerFase(riga.fase_ordine),
    formattaPrezzo,
    voceDiario,
    visto,
    votoUtente: voceDiario ? voceDiario.voto : null,
    recensioneUtente: voceDiario ? voceDiario.note : null
  });
});

module.exports = router;
