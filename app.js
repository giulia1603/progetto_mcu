const express = require('express');
const path = require('path');
const filmsRouter = require('./routes/films');
const accountsRouter = require('./routes/accounts');
const personalRouter = require('./routes/personal');
const { sessionMiddleware } = require('./middleware/account_session');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/copertine', express.static(path.join(__dirname, 'copertine')));
app.use(express.urlencoded({ extended: false, limit: '16kb' }));
app.use(sessionMiddleware);
app.use(accountsRouter);
// Le route personali precedono il catalogo e vincolano tutte le query all'utente autenticato.
app.use(personalRouter);
app.use(filmsRouter);
app.use((req, res) => res.status(404).render('404', { pagina: 'Pagina non trovata', messaggio: 'La pagina richiesta non esiste.' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('404', { pagina: 'Errore del server', messaggio: 'Si è verificato un errore imprevisto. Riprova più tardi.' });
});
if (require.main === module) app.listen(PORT, () => console.log(`\nMCU Hub è online su http://localhost:${PORT}\n`));
module.exports = app;
