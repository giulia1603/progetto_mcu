# MCU Hub — raccomandazioni personalizzate

MCU Hub usa Node.js, Express, EJS e SQLite (`better-sqlite3`). Tutte le funzionalità e il motore di raccomandazione funzionano localmente, senza API esterne.

## Avvio e test

Richiede Node.js 22+ e npm:

```bash
npm install
npm run init-db
npm start
```

Apri http://localhost:3000. Per i test automatizzati: `npm test`.

`npm run init-db` e l'avvio del server applicano migrazioni idempotenti: creano/aggiornano schema e profili senza eliminare account o watchlist. Il database SQLite locale è `db/mcu.db`.

## Raccomandazioni «Consigliati per te»

La pagina `/consigliati` è riservata agli utenti autenticati. Il server legge i titoli con `visto = 1` esclusivamente da `personal_watchlist` dell'utente corrente. Ogni richiesta ricalcola il profilo, quindi le raccomandazioni si aggiornano quando si aggiunge, modifica o elimina una visione.

### Dati e migrazione

La tabella `film_features` contiene una riga per titolo: `film_id`, `features_json` e `updated_at`. `db/recommendations.js` deriva il profilo dai metadati locali di `film` (titolo, tipo, sinossi e regista). Il profilo registra caratteristiche pesate per genere, tono, temi, ambientazione, formato e personaggi riconosciuti; gli alias dei personaggi descrivono contenuti, non collegano manualmente titoli a raccomandazioni. La migrazione aggiorna i profili per tutto il catalogo a ogni avvio, comprese le nuove voci, mantenendo intatti i dati personali.

### Calcolo dell'affinità

1. Viene sommato il vettore delle caratteristiche dei titoli visti dall'utente, tenendo conto dei pesi di ogni caratteristica.
2. Per ogni titolo uscito e non ancora visto si calcola il coseno tra il vettore-preferenze e il vettore del titolo: `dot(preferenze, titolo) / (norma(preferenze) * norma(titolo))`.
3. Il risultato viene convertito in percentuale intera (0–100). I titoli senza caratteristiche condivise non vengono suggeriti.
4. I risultati sono ordinati per affinità decrescente, poi per caratteristiche condivise e data d'uscita, e limitati ai primi sei. La motivazione cita le caratteristiche effettivamente condivise.

I candidati già visti e quelli con stato `prossima_uscita` sono esclusi. «Aggiungi alla watchlist» salva il titolo per l'account corrente senza segnarlo come visto; la richiesta è protetta da CSRF. Nessun dato delle watchlist viene condiviso tra utenti.

## Componenti principali

- `db/recommendations.js`: tassonomia, estrazione profili, migrazione e algoritmo content-based.
- `db/database.js`, `db/init_db.js`: migrazioni runtime e inizializzazione catalogo.
- `routes/personal.js`: watchlist privata e route raccomandazioni autenticate.
- `views/recommendations.ejs`: affinità, motivazioni e aggiunta alla watchlist.
- `test/recommendations.test.js`: profili, migrazione, utenti con gusti distinti, filtri ed esclusioni.

Il catalogo, il My MCU Journal e le copertine restano gestiti dalle rispettive funzioni preesistenti.
