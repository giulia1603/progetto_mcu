const express = require('express');
const fs = require('fs');
const path = require('path');
const db = require('../db/database');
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
    formattaPrezzo
  });
});

module.exports = router;
