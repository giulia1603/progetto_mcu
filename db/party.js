const fs = require('fs');
const path = require('path');
const { featureLabels } = require('./recommendations');

const COPERTINE_DIR = path.join(__dirname, '..', 'copertine');

function normalizeDirector(value) {
  return String(value || '').toLocaleLowerCase('it').trim();
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Incrocia i diari dei partecipanti e restituisce i titoli usciti che nessuno
 * ha ancora visto, ordinati per affinità con i gusti comuni del gruppo.
 *
 * Segnali usati:
 * - feature estratte da titolo, sintesi, tipo e regia (tabella film_features);
 * - peso del voto: >=4 conta molto, 3 in modo neutro, <3 poco;
 * - fase ricorrente e regista ricorrente tra i titoli apprezzati.
 */
function buildPartyCandidates(db, participantIds, limit = 24) {
  const ids = [...new Set(participantIds.map((id) => Number.parseInt(id, 10)).filter((id) => Number.isInteger(id) && id > 0))];
  if (!ids.length) return { candidates: [], eligible: 0, hasPreferences: false };

  const placeholders = ids.map(() => '?').join(',');
  const history = db.prepare(`
    SELECT w.user_id, w.voto, f.fase_id, f.regista, ff.features_json
    FROM personal_watchlist w
    JOIN film f ON f.id = w.film_id
    JOIN film_features ff ON ff.film_id = f.id
    WHERE w.user_id IN (${placeholders}) AND w.visto = 1
  `).all(...ids);

  const preference = new Map();
  const phasePreference = new Map();
  const directorPreference = new Map();

  for (const row of history) {
    const weight = row.voto == null ? 0.9 : row.voto >= 4 ? 1.2 : row.voto === 3 ? 0.7 : 0.35;
    let features = {};
    try {
      features = JSON.parse(row.features_json || '{}');
    } catch (_) {
      features = {};
    }
    for (const [key, value] of Object.entries(features)) {
      preference.set(key, (preference.get(key) || 0) + value * weight);
    }
    if (row.fase_id) phasePreference.set(row.fase_id, (phasePreference.get(row.fase_id) || 0) + weight);
    const director = normalizeDirector(row.regista);
    if (director) directorPreference.set(director, (directorPreference.get(director) || 0) + weight);
  }

  const preferenceNorm = Math.sqrt([...preference.values()].reduce((sum, value) => sum + value * value, 0));
  const labels = featureLabels();

  const rows = db.prepare(`
    SELECT f.id, f.titolo, f.tipo, f.anno_uscita, f.data_uscita, f.sintesi, f.regista,
      f.nome_file_copertina, f.fase_id, f.ordine_uscita,
      p.nome AS fase_nome, p.ordine AS fase_ordine, ff.features_json
    FROM film f
    JOIN fasi p ON p.id = f.fase_id
    JOIN film_features ff ON ff.film_id = f.id
    WHERE f.stato = 'uscito'
      AND NOT EXISTS (
        SELECT 1 FROM personal_watchlist w
        WHERE w.film_id = f.id AND w.visto = 1 AND w.user_id IN (${placeholders})
      )
    ORDER BY p.ordine ASC, (f.ordine_uscita IS NULL) ASC, f.ordine_uscita ASC, f.data_uscita ASC, f.id ASC
  `).all(...ids);

  const scored = [];
  for (const row of rows) {
    let profile = {};
    try {
      profile = JSON.parse(row.features_json || '{}');
    } catch (_) {
      profile = {};
    }

    const dot = Object.entries(profile).reduce((sum, [key, value]) => sum + value * (preference.get(key) || 0), 0);
    const profileNorm = Math.sqrt(Object.values(profile).reduce((sum, value) => sum + value * value, 0));
    let affinity = preferenceNorm && profileNorm ? Math.round((dot / (preferenceNorm * profileNorm)) * 100) : 0;
    affinity = clamp(affinity, 0, 100);

    const phaseWeight = phasePreference.get(row.fase_id) || 0;
    const directorWeight = directorPreference.get(normalizeDirector(row.regista)) || 0;
    const phaseBonus = phaseWeight ? Math.min(8, 2 + phaseWeight * 1.5) : 0;
    const directorBonus = directorWeight ? Math.min(9, 2 + directorWeight * 1.8) : 0;
    const score = Math.round(clamp(affinity + phaseBonus + directorBonus, 0, 100));

    const shared = Object.keys(profile)
      .filter((key) => preference.has(key) && !key.startsWith('formato:'))
      .sort((a, b) => profile[b] * preference.get(b) - profile[a] * preference.get(a))
      .slice(0, 3)
      .map((key) => labels[key] || key);

    const motives = [];
    if (shared.length) motives.push(`condivide ${shared.join(', ')}`);
    if (directorWeight) motives.push(`regia di ${row.regista}`);
    if (phaseWeight) motives.push(row.fase_nome);
    if (!motives.length) motives.push('titolo uscito che nessun partecipante ha ancora visto');

    scored.push({
      id: row.id,
      titolo: row.titolo,
      tipo: row.tipo,
      anno_uscita: row.anno_uscita,
      data_uscita: row.data_uscita,
      regista: row.regista,
      fase_id: row.fase_id,
      fase_nome: row.fase_nome,
      fase_ordine: row.fase_ordine,
      nome_file_copertina: row.nome_file_copertina,
      copertina: Boolean(row.nome_file_copertina && fs.existsSync(path.join(COPERTINE_DIR, row.nome_file_copertina))),
      affinity,
      score,
      sharedFeatures: shared,
      motivo: motives.join(' · ')
    });
  }

  scored.sort((a, b) => b.score - a.score || b.sharedFeatures.length - a.sharedFeatures.length
    || (a.data_uscita || '').localeCompare(b.data_uscita || '') || a.id - b.id);

  return {
    candidates: scored.slice(0, Math.max(1, Math.min(60, limit))),
    eligible: scored.length,
    hasPreferences: preferenceNorm > 0
  };
}

module.exports = { buildPartyCandidates };
