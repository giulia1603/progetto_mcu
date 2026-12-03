const assert = require('node:assert/strict');
const { test } = require('node:test');
const Database = require('better-sqlite3');
const { ensureRecommendationSchema, buildRecommendations, extractFeatures } = require('../db/recommendations');

function fixtureDb() {
  const db = new Database(':memory:');
  db.pragma('foreign_keys = ON');
  db.exec(`CREATE TABLE fasi (id INTEGER PRIMARY KEY, nome TEXT, ordine INTEGER);
    CREATE TABLE film (id INTEGER PRIMARY KEY, titolo TEXT, tipo TEXT, stato TEXT, anno_uscita INTEGER, data_uscita TEXT, sintesi TEXT, regista TEXT, nome_file_copertina TEXT, fase_id INTEGER, ordine_uscita INTEGER, ordine_cronologico INTEGER);
    CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, email TEXT, password_hash TEXT);
    CREATE TABLE personal_watchlist (id INTEGER PRIMARY KEY, user_id INTEGER, film_id INTEGER, visto INTEGER, FOREIGN KEY(user_id) REFERENCES users(id), FOREIGN KEY(film_id) REFERENCES film(id));
    INSERT INTO fasi VALUES (1, 'Fase 1', 1);
    INSERT INTO users VALUES (1, 'uno', 'uno@example.test', 'x');
    INSERT INTO users VALUES (2, 'due', 'due@example.test', 'x');`);
  const add = db.prepare('INSERT INTO film VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)');
  add.run(1, 'Iron Man', 'film', 'uscito', 2008, '2008-05-01', 'Tony Stark, geniale inventore, costruisce una armatura tecnologica e affronta una crisi personale.', 'Jon Favreau', null, 1, 1);
  add.run(2, 'Iron Man 2', 'film', 'uscito', 2010, '2010-04-30', 'Tony Stark affronta nuove minacce con la sua armatura e tecnologia.', 'Jon Favreau', null, 2, 2);
  add.run(3, 'Guardiani della Galassia', 'film', 'uscito', 2014, '2014-10-22', 'Peter Quill e Rocket guidano un gruppo di improbabili fuorilegge in una avventura spaziale piena di ironia, sarcasmo e umorismo.', 'James Gunn', null, 3, 3);
  add.run(4, 'Captain America: The Winter Soldier', 'film', 'uscito', 2014, '2014-03-26', 'Steve Rogers scopre una cospirazione nello S.H.I.E.L.D. e affronta spionaggio e intrighi politici.', 'Russo', null, 4, 4);
  add.run(5, 'Captain America: Civil War', 'film', 'uscito', 2016, '2016-05-04', 'Steve Rogers e Tony Stark si scontrano in una crisi politica che divide gli Avengers.', 'Russo', null, 5, 5);
  add.run(6, 'Avengers: Doomsday', 'film', 'prossima_uscita', 2026, '2026-12-16', 'Tony Stark e gli Avengers affrontano una minaccia tecnologica.', 'Russo', null, 6, 6);
  return db;
}

test('profili feature persistiti e migrazione ripetibile', () => {
  const db = fixtureDb();
  ensureRecommendationSchema(db); ensureRecommendationSchema(db);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM film_features').get().n, 6);
  const iron = JSON.parse(db.prepare('SELECT features_json FROM film_features WHERE film_id=1').get().features_json);
  assert.ok(iron['personaggio:tony-stark']); assert.ok(iron['tech:advanced']);
  db.close();
});

test('content-based: Iron Man e spionaggio producono risultati pertinenti e profili distinti', () => {
  const db = fixtureDb(); ensureRecommendationSchema(db);
  db.prepare('INSERT INTO personal_watchlist (user_id, film_id, visto) VALUES (1, 1, 1)').run();
  db.prepare('INSERT INTO personal_watchlist (user_id, film_id, visto) VALUES (2, 4, 1)').run();
  const ironPicks = buildRecommendations(db, 1, 6);
  const spyPicks = buildRecommendations(db, 2, 6);
  assert.ok(ironPicks.length > 0); assert.ok(spyPicks.length > 0);
  assert.equal(ironPicks[0].titolo, 'Iron Man 2');
  assert.ok(ironPicks[0].affinity > 0 && ironPicks[0].affinity <= 100);
  assert.match(ironPicks[0].motivo, /Tony Stark|tecnologia/i);
  assert.match(spyPicks[0].motivo, /spionaggio|intrighi politici|Steve Rogers/i);
  assert.notDeepEqual(ironPicks.map((film) => film.id), spyPicks.map((film) => film.id));
  assert.ok(ironPicks.every((film) => film.id !== 1 && film.stato === 'uscito'));
  assert.ok(ironPicks.length <= 6);
  db.close();
});

test('un profilo non produce motivazioni generiche quando non condivide caratteristiche', () => {
  const profile = extractFeatures({ titolo: 'Titolo sconosciuto', sintesi: 'Un viaggio particolare senza termini del catalogo.', tipo: 'film' });
  assert.deepEqual(Object.keys(profile), ['formato:film']);
});
