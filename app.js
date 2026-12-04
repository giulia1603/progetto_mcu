const express = require('express');
const path = require('path');
const filmsRouter = require('./routes/films');
const accountsRouter = require('./routes/accounts');
const socialRouter = require('./routes/social');
const personalRouter = require('./routes/personal');
const { sessionMiddleware } = require('./middleware/account_session');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/copertine', express.static(path.join(__dirname, 'copertine')));
app.use(express.urlencoded({ extended: false, limit: '16kb' }));
// Post/Redirect/Get: successful form submissions must not be replayed on refresh.
app.use((req, res, next) => {
  const redirect = res.redirect;
  res.redirect = function postRedirect(status, destination) {
    if (req.method === 'POST') {
      if (typeof status === 'number') {
        if (status === 302) status = 303;
      } else {
        destination = status;
        status = 303;
      }
    }
    return typeof destination === 'undefined'
      ? redirect.call(this, status)
      : redirect.call(this, status, destination);
  };
  next();
});
app.use(sessionMiddleware);
app.use(accountsRouter);
app.use(socialRouter);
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
