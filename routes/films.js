const express = require('express');
const fs = require('fs');
const path = require('path');
const db = require('../db/database');

const router = express.Router();
const COPERTINE_DIR = path.join(__dirname, '..', 'copertine');
const ORDINI_AMMESSI = ['uscita', 'cronologico'];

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

  res.render('film', {
    pagina: riga.titolo,
    film: arricchisci(riga),
    saga: sagaPerFase(riga.fase_ordine)
  });
});

module.exports = router;
