const FEATURE_DEFINITIONS = [
  { key: 'genere:azione', label: 'azione', weight: 1.3, terms: ['azione', 'combattimento', 'battaglia', 'missione', 'scontro', 'inseguimento', 'vigilante', 'eroe', 'eroina', 'super-soldato'] },
  { key: 'genere:spy', label: 'spionaggio', weight: 1.5, terms: ['spia', 'spionaggio', 'spie', 'infiltrazione', 'cospirazione', 'intelligence', 's.h.i.e.l.d', 'hydra', 'assassino', 'assassina', 'ronin'] },
  { key: 'genere:sci-fi', label: 'fantascienza', weight: 1.2, terms: ['fantascienza', 'spazio', 'galassia', 'galassie', 'cosmico', 'cosmica', 'alieni', 'alieno', 'pianeta', 'extraterrestre', 'astronave', 'regno quantico', 'celestiali'] },
  { key: 'genere:fantasy', label: 'fantasy e magia', weight: 1.15, terms: ['magia', 'magico', 'magica', 'strega', 'streghe', 'stregoneria', 'incantesimo', 'mistico', 'mistica', 'asgard', 'dio', 'dei', 'mitologia'] },
  { key: 'genere:thriller', label: 'thriller e mistero', weight: 1.3, terms: ['thriller', 'mistero', 'misteriosa', 'misterioso', 'indagine', 'indagare', 'segreto', 'segreti', 'intrigo', 'minaccia', 'cospirazione'] },
  { key: 'genere:drama', label: 'dramma', weight: 1.15, terms: ['dramma', 'lutto', 'perdita', 'trauma', 'dolore', 'sacrificio', 'vendetta', 'crisi personale', 'demoni', 'sofferenza'] },
  { key: 'genere:comedy', label: 'commedia', weight: 1.25, terms: ['commedia', 'comico', 'comica', 'umorismo', 'umoristico', 'sitcom', 'parodia', 'sarcasmo', 'sarcastico', 'sarcastica', 'battuta', 'battute', 'ironia', 'ironico', 'ironica', 'divertente'] },
  { key: 'tono:light', label: 'tono leggero e ironico', weight: 1.2, terms: ['leggero', 'leggera', 'ironia', 'ironico', 'ironica', 'umorismo', 'sarcasmo', 'sarcastico', 'comico', 'sitcom', 'avventura', 'divertente'] },
  { key: 'tono:dark', label: 'toni cupi e drammatici', weight: 1.15, terms: ['oscuro', 'oscura', 'cupo', 'cupa', 'drammatico', 'drammatica', 'lutto', 'trauma', 'vendetta', 'perdita', 'crisi'] },
  { key: 'tema:identity', label: 'identità e crescita personale', weight: 1.05, terms: ['identità', 'passato', 'origini', 'crescita', 'responsabilità', 'riscatto', 'riscattarsi', 'accettare se', 'scopre chi', 'mentore'] },
  { key: 'tema:family', label: 'famiglia e legami', weight: 1.0, terms: ['famiglia', 'familiare', 'fratello', 'fratelli', 'padre', 'madre', 'figlia', 'figlio', 'amicizia', 'amici', 'legame', 'legami'] },
  { key: 'tema:politics', label: 'intrighi politici e potere', weight: 1.25, terms: ['politic', 'governo', 'presidente', 'potere', 'organizzazione', 'controllo', 'autorità', 'sindaco', 'cospirazione', 'stabilità'] },
  { key: 'tema:heroism', label: 'eroismo e responsabilità', weight: 1.0, terms: ['eroe', 'eroina', 'eroi', 'salvare', 'proteggere', 'responsabilità', 'umanità', 'terra', 'vendicatore', 'avengers'] },
  { key: 'tema:multiverse', label: 'multiverso e realtà alternative', weight: 1.1, terms: ['multiverso', 'linee temporali', 'linea temporale', 'realtà alternative', 'dimensioni', 'universi', 'viaggio nel tempo', 'tva'] },
  { key: 'tech:advanced', label: 'tecnologia e invenzioni', weight: 1.3, terms: ['tecnologia', 'tecnologico', 'tecnologica', 'inventore', 'inventrice', 'invenzione', 'armatura', 'intelligenza artificiale', 'robot', 'vibranio', 'scienziato', 'scienziata', 'mit'] },
  { key: 'setting:earth', label: 'ambientazione terrestre', weight: .8, terms: ['terra', 'new york', 'wakanda', 'oklahoma', 'jersey city', 'wakand', 'new jersey', 'washington'] },
  { key: 'setting:space', label: 'ambientazione spaziale', weight: 1.0, terms: ['galassia', 'galassie', 'spazio', 'cosmico', 'pianeta', 'universo', 'celestiali', 'regno quantico'] },
  { key: 'format:animation', label: 'animazione e realtà alternative', weight: .7, terms: ['animata', 'animato', 'antologica', 'antologico', 'what if'] }
];

// Alias narrativi estratti dai metadati/sinossi: rappresentano personaggi, non suggerimenti fissi.
const CHARACTER_ALIASES = [
  ['personaggio:tony-stark', 'Tony Stark', ['tony stark', 'iron man', 'iron man 2', 'iron man 3']],
  ['personaggio:steve-rogers', 'Steve Rogers', ['steve rogers', 'captain america', 'soldato d’inverno', 'soldato d inverno']],
  ['personaggio:thor', 'Thor', ['thor', 'asgard']],
  ['personaggio:peter-quill', 'Peter Quill', ['peter quill', 'star-lord', 'star lord', 'guardiani della galassia']],
  ['personaggio:rocket', 'Rocket', ['rocket', 'guardiani della galassia']],
  ['personaggio:scott-lang', 'Scott Lang', ['scott lang', 'ant-man', 'ant man']],
  ['personaggio:spider-man', 'Spider-Man', ['peter parker', 'spider-man', 'spider man']],
  ['personaggio:doctor-strange', 'Doctor Strange', ['stephen strange', 'doctor strange']],
  ['personaggio:wanda', 'Wanda Maximoff', ['wanda maximoff', 'wanda', 'scarlet witch']],
  ['personaggio:loki', 'Loki', ['loki']],
  ['personaggio:natasha', 'Natasha Romanoff', ['natasha romanoff', 'black widow', 'vedova nera']],
  ['personaggio:captain-marvel', 'Carol Danvers', ['carol danvers', 'captain marvel']],
  ['personaggio:black-panther', 'Black Panther e Wakanda', ['t’challa', "t'challa", 'black panther', 'wakanda']],
  ['personaggio:avengers', 'Gli Avengers', ['avengers', 'vendicatori']],
  ['personaggio:clint-barton', 'Clint Barton', ['clint barton', 'hawkeye', 'occhio di falco']],
  ['personaggio:wanda-vision', 'Wanda e Vision', ['wandavision', 'wanda maximoff', 'vision']],
  ['personaggio:kamala', 'Kamala Khan', ['kamala khan', 'ms. marvel', 'ms marvel']],
  ['personaggio:daredevil', 'Matt Murdock', ['matt murdock', 'daredevil', 'wilson fisk']],
  ['personaggio:deadpool', 'Deadpool', ['wade wilson', 'deadpool']],
  ['personaggio:reed-richards', 'Fantastici Quattro', ['fantastici quattro', 'fantastic four', 'silver surfer', 'galactus']]
];

function normalize(text) {
  return String(text || '').toLocaleLowerCase('it').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ');
}

function extractFeatures(film) {
  const text = normalize(`${film.titolo || ''} ${film.sintesi || ''} ${film.tipo || ''} ${film.regista || ''}`);
  const profile = {};
  for (const definition of FEATURE_DEFINITIONS) {
    const hits = definition.terms.filter((term) => text.includes(normalize(term))).length;
    if (hits) profile[definition.key] = Math.min(definition.weight * (1 + Math.log2(hits)), definition.weight * 2.5);
  }
  for (const [key, , aliases] of CHARACTER_ALIASES) {
    if (aliases.some((alias) => text.includes(normalize(alias)))) profile[key] = 1.8;
  }
  // Un genere minimo derivato dai dati esistenti evita profili vuoti senza
  // introdurre segnali comuni che appiattirebbero l'affinità tra tutti i titoli.
  if (film.tipo === 'serie') profile['formato:serie'] = .35;
  else profile['formato:film'] = .35;
  return profile;
}

function featureLabels() {
  return Object.fromEntries([
    ...FEATURE_DEFINITIONS.map(({ key, label }) => [key, label]),
    ...CHARACTER_ALIASES.map(([key, label]) => [key, `personaggio: ${label}`]),
    ['formato:serie', 'formato serie TV'], ['formato:film', 'formato film']
  ]);
}

function capitalizza(label) {
  return label ? label.charAt(0).toLocaleUpperCase('it') + label.slice(1) : label;
}

/** Crea e aggiorna in-place i profili dei titoli dal catalogo locale. */
function ensureRecommendationSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS film_features (
      film_id INTEGER PRIMARY KEY,
      features_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (film_id) REFERENCES film(id) ON DELETE CASCADE
    );
  `);
  const upsert = db.prepare(`INSERT INTO film_features (film_id, features_json, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP) ON CONFLICT(film_id) DO UPDATE SET features_json = excluded.features_json, updated_at = CURRENT_TIMESTAMP`);
  const sync = db.transaction(() => {
    const films = db.prepare('SELECT id, titolo, tipo, sintesi, regista FROM film').all();
    for (const film of films) upsert.run(film.id, JSON.stringify(extractFeatures(film)));
  });
  sync();
}

function buildRecommendations(db, userId, limit = 6) {
  const labels = featureLabels();
  const seen = db.prepare(`SELECT f.id, f.titolo, ff.features_json FROM personal_watchlist w JOIN film f ON f.id = w.film_id JOIN film_features ff ON ff.film_id = f.id WHERE w.user_id = ? AND w.visto = 1`).all(userId);
  if (!seen.length) return [];
  const seenIds = new Set(seen.map((row) => row.id));
  const seenProfiles = seen.map((row) => ({
    id: row.id,
    titolo: row.titolo,
    profile: JSON.parse(row.features_json)
  }));
  const preference = new Map();
  for (const row of seenProfiles) {
    for (const [key, value] of Object.entries(row.profile)) {
      preference.set(key, (preference.get(key) || 0) + value);
    }
  }
  const preferenceNorm = Math.sqrt([...preference.values()].reduce((sum, value) => sum + value * value, 0));
  if (!preferenceNorm) return [];
  const candidates = db.prepare(`SELECT f.id, f.titolo, f.tipo, f.stato, f.anno_uscita, f.data_uscita, f.sintesi, f.regista, f.nome_file_copertina, f.fase_id, f.ordine_uscita, f.ordine_cronologico, p.nome AS fase_nome, p.ordine AS fase_ordine, ff.features_json FROM film f JOIN fasi p ON p.id = f.fase_id JOIN film_features ff ON ff.film_id = f.id WHERE f.stato = 'uscito'`).all();
  const scored = [];
  for (const film of candidates) {
    if (seenIds.has(film.id)) continue;
    const profile = JSON.parse(film.features_json);
    const dot = Object.entries(profile).reduce((sum, [key, value]) => sum + value * (preference.get(key) || 0), 0);
    if (dot <= 0) continue;
    const candidateNorm = Math.sqrt(Object.values(profile).reduce((sum, value) => sum + value * value, 0));
    const affinity = Math.max(0, Math.min(100, Math.round((dot / (preferenceNorm * candidateNorm)) * 100)));
    if (!affinity) continue;
    const shared = Object.keys(profile)
      .filter((key) => preference.has(key) && !key.startsWith('formato:'))
      .sort((a, b) => profile[b] * preference.get(b) - profile[a] * preference.get(a));

    // Dividiamo le affinità in personaggi e generi/temi, senza duplicati.
    const personaggiComuni = [];
    const generiComuni = [];
    for (const key of shared) {
      if (key.startsWith('personaggio:')) {
        const nome = (labels[key] || key).replace(/^personaggio:\s*/i, '');
        if (nome && !personaggiComuni.includes(nome)) personaggiComuni.push(nome);
      } else {
        const genere = capitalizza(labels[key] || key);
        if (genere && !generiComuni.includes(genere)) generiComuni.push(genere);
      }
    }

    // Titoli già visti che hanno realmente contribuito al consiglio: ordinati
    // per sovrapposizione di personaggi/generi con il candidato.
    const titoliCorrelati = seenProfiles
      .map((entry) => ({
        titolo: entry.titolo,
        overlap: shared.reduce((sum, key) => sum + (entry.profile[key] || 0) * (profile[key] || 0), 0)
      }))
      .filter((entry) => entry.overlap > 0)
      .sort((a, b) => b.overlap - a.overlap)
      .slice(0, 3)
      .map((entry) => entry.titolo);

    const sharedTop = shared.slice(0, 3);
    const motive = sharedTop.map((key) => labels[key] || key).join(', ');
    scored.push({
      ...film,
      features_json: undefined,
      copertina: Boolean(film.nome_file_copertina && require('fs').existsSync(require('path').join(__dirname, '..', 'copertine', film.nome_file_copertina))),
      affinity,
      sharedFeatures: sharedTop.map((key) => labels[key] || key),
      titoliCorrelati,
      personaggiComuni: personaggiComuni.slice(0, 3),
      generiComuni: generiComuni.slice(0, 3),
      motivo: motive ? `Affinità ${affinity}%: condivide ${motive} con i titoli che hai visto.` : `Affinità ${affinity}% con il tuo profilo di visione.`
    });
  }
  return scored.sort((a, b) => b.affinity - a.affinity || b.sharedFeatures.length - a.sharedFeatures.length || (a.data_uscita || '').localeCompare(b.data_uscita || '') || a.id - b.id).slice(0, Math.max(0, Math.min(6, limit)));
}

module.exports = { FEATURE_DEFINITIONS, CHARACTER_ALIASES, extractFeatures, featureLabels, ensureRecommendationSchema, buildRecommendations };
