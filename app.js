const express = require('express');
const path = require('path');

const filmsRouter = require('./routes/films');
const accountsRouter = require('./routes/accounts');
const { sessionMiddleware } = require('./middleware/account_session');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Template engine e viste
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// File statici
app.use(express.static(path.join(__dirname, 'public')));
app.use('/copertine', express.static(path.join(__dirname, 'copertine')));

// Corpo dei form e sessione account
app.use(express.urlencoded({ extended: false, limit: '16kb' }));
app.use(sessionMiddleware);

// Rotte
app.use(accountsRouter);
app.use(filmsRouter);

// 404
app.use((req, res) => {
  res.status(404).render('404', {
    pagina: 'Pagina non trovata',
    messaggio: 'La pagina richiesta non esiste.'
  });
});

// Gestione errori
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('404', {
    pagina: 'Errore del server',
    messaggio: 'Si è verificato un errore imprevisto. Riprova più tardi.'
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`\nMCU Hub è online su http://localhost:${PORT}\n`);
  });
}

module.exports = app;
