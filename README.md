# MCU Hub

## 1. Descrizione generale del progetto

MCU Hub è un'applicazione web locale dedicata al Marvel Cinematic Universe (MCU). Il progetto presenta un catalogo di film e serie TV organizzato nelle sei Fasi ufficiali, offre la consultazione degli ordini di uscita e cronologico e permette di visualizzare i titoli programmati tra le prossime uscite.

Il sistema include la gestione degli utenti, una watchlist personale denominata **My MCU Journal**, un diario delle visualizzazioni con voto, note e data di visione, e un motore di raccomandazione content-based basato sui metadati e sulle sinossi dei titoli già contrassegnati come visti.

Il progetto è stato sviluppato come applicazione didattica per l'esame di Basi di Dati: persistenza relazionale con SQLite, migrazioni dello schema, vincoli di integrità referenziale, gestione delle relazioni utente-titolo e isolamento dei dati personali sono elementi centrali dell'implementazione.

## 2. Tecnologie utilizzate

- **Node.js 22 o superiore** — runtime JavaScript del server.
- **npm** — gestione delle dipendenze e dei comandi di avvio.
- **Express 5** — gestione delle route HTTP e dei middleware.
- **EJS** — rendering lato server dei template HTML.
- **SQLite** — database relazionale locale.
- **better-sqlite3** — accesso sincrono al database SQLite.
- **JavaScript** — logica applicativa, migrazioni e test.
- **HTML, CSS e JavaScript browser** — interfaccia e componenti interattivi.
- **Node.js Test Runner** — suite di test automatici tramite `node --test`.

Il database e tutte le funzionalità principali operano localmente. Il catalogo è inizializzato dal file `seed_data.json` e arricchito da ordini importati da `db/title_orders.json`.

## 3. Catalogo di film e serie TV Marvel

Il catalogo contiene informazioni su:

- titolo;
- tipo, film o serie TV;
- anno e data di uscita;
- sintesi;
- regista;
- stato del titolo;
- copertina;
- Fase di appartenenza;
- ordine di uscita;
- ordine cronologico.

I dati presenti in `seed_data.json` comprendono **61 titoli verificati**:

- **40 film**;
- **21 serie TV**;
- suddivisione nelle **Fasi 1–6**.

Le Fasi 1–3 costituiscono la **Saga dell'Infinito**; le Fasi 4–6 costituiscono la **Saga del Multiverso**.

Ogni scheda titolo espone i dati principali del film o della serie. Per i titoli presenti in `data/title_watch_data.json`, la pagina mostra inoltre informazioni e collegamenti relativi alla disponibilità su piattaforme di streaming, insieme a dati esterni eventualmente disponibili.

## 4. Ordinamento cronologico e per data di uscita

MCU Hub rende disponibili due modalità di consultazione del catalogo:

- **Ordine di uscita** — presenta i titoli secondo la sequenza di pubblicazione, organizzata per Fase e completata dalla data di uscita.
- **Ordine cronologico** — presenta i titoli secondo la sequenza narrativa indicata nei dati locali.

Gli ordini sono memorizzati nelle colonne `ordine_uscita` e `ordine_cronologico` della tabella `film`. Il modulo `db/apply_title_orders.js` aggiorna tali valori a partire da `db/title_orders.json`.

Nella visualizzazione per uscita sono applicati, in ordine:

1. il numero della Fase;
2. la presenza dell'ordine di uscita;
3. `ordine_uscita`;
4. `data_uscita`;
5. identificativo del titolo.

Nella visualizzazione cronologica vengono considerati prima i titoli associati a un ordine, quindi la data di uscita e l'identificativo come criteri secondari.

## 5. Prossime uscite

La sezione **Prossime uscite** mostra esclusivamente i titoli aventi `stato = 'prossima_uscita'`. Nel catalogo attuale sono documentati:

- **Avengers: Doomsday**, 16 dicembre 2026;
- **Avengers: Secret Wars**, 17 dicembre 2027.

La selezione è ordinata per `data_uscita` crescente. L'area dedicata consente inoltre di consultare i titoli propedeutici associati alle prossime pubblicazioni e di tornare alla pagina delle uscite.

I titoli contrassegnati come prossima uscita sono esclusi dal motore di raccomandazione finché non risultano pubblicati nello stato `uscito`.

## 6. Registrazione, login e logout

### Registrazione

La pagina `/register` consente la creazione di un account mediante:

- username;
- indirizzo email;
- password.

Le regole implementate sono:

- username da 3 a 30 caratteri, composto da lettere, numeri, trattino o underscore;
- email valida e lunga al massimo 254 caratteri;
- password da 10 a 128 caratteri;
- username univoco, con confronto case-insensitive;
- email univoca, normalizzata in minuscolo e salvata con confronto case-insensitive.

Dopo la registrazione viene creato automaticamente un nuovo account e avviata una sessione autenticata.

### Login

La pagina `/login` autentica l'utente tramite email e password. In caso di credenziali errate viene restituito un messaggio generico che non distingue quale dato sia incorretto.

### Logout

La route di logout elimina dal database la sessione associata all'utente e rimuove i cookie di sessione e CSRF. Il token precedente viene inoltre invalidato lato server, rendendo le aree personali non accessibili anche se viene riutilizzato manualmente.

Le sessioni scadute vengono eliminate durante l'inizializzazione del middleware.

## 7. Gestione degli account e sicurezza delle password

Le password non vengono conservate in chiaro. La password viene elaborata con `scrypt`, includendo un sale casuale di 16 byte; il formato memorizzato è:

```text
scrypt$<salt_esadecimale>$<hash_esadecimale>
```

La verifica utilizza `crypto.timingSafeEqual` per confrontare in modo sicuro i digest derivati.

Ogni sessione contiene:

- identificativo dell'utente;
- hash SHA-256 del token di sessione;
- token CSRF;
- data di creazione;
- data di scadenza.

Il token reale di sessione è conservato in un cookie `httpOnly`. Il cookie CSRF è leggibile dall'interfaccia e deve essere ritrasmesso nei moduli POST. Nel test delle richieste, i POST vengono rifiutati quando il token manca o non coincide.

Le sessioni hanno una durata di 30 giorni. In produzione i cookie di sessione hanno il flag `secure`; i cookie utilizzano `sameSite=lax` e sono limitati al percorso principale del sito.

I dati personali sono isolati per `user_id`. Le route `/journal` e `/consigliati` reindirizzano alla pagina di login quando l'utente non è autenticato.

## 8. Watchlist personali e My MCU Journal

**My MCU Journal** è disponibile agli utenti autenticati nella route `/journal`.

Ogni voce personale può contenere:

- un titolo del catalogo;
- lo stato visto o da vedere;
- un voto da 1 a 5;
- una nota personale, limitata a 4000 caratteri;
- una data di visione;
- un doodle associato al titolo.

Le operazioni disponibili sono:

- aggiunta di un nuovo titolo;
- modifica di una voce esistente;
- eliminazione della voce;
- consultazione della watchlist personale;
- visualizzazione del progresso complessivo di visualizzazione.

Il progresso viene calcolato contando i titoli marcati come `visto = 1` rispetto al numero totale dei titoli presenti nel catalogo.

Ogni account può avere una sola voce per ciascun titolo, grazie alla chiave univoca composta da `user_id` e `film_id`. Le modifiche e le eliminazioni sono vincolate sia all'identificativo della voce sia all'utente autenticato, evitando che un account possa gestire le voci di un altro account.

La tabella `journal` costituisce il diario legacy, conservato dalle versioni precedenti del progetto senza attribuzione agli account. I dati attivi delle watchlist personali sono invece memorizzati in `personal_watchlist`.

## 9. Sistema di raccomandazione content-based

### 9.1 Accesso e personalizzazione

La pagina `/consigliati` è riservata agli utenti autenticati. Le raccomandazioni vengono ricalcolate a ogni richiesta a partire esclusivamente dai titoli dell'utente corrente che hanno `visto = 1` nella tabella `personal_watchlist`.

Due utenti possono ottenere risultati diversi perché il vettore delle preferenze viene costruito separatamente per ogni account. Un utente senza titoli contrassegnati come visti non riceve raccomandazioni.

### 9.2 Profili dei titoli

Per ogni titolo viene creato e memorizzato nella tabella `film_features` un profilo JSON basato su:

- titolo;
- tipo;
- sintesi;
- regista.

Il testo viene normalizzato con conversione minuscola, rimozione degli accenti e normalizzazione degli apostrofi. I termini vengono confrontati con una tassonomia locale di caratteristiche:

- genere: azione, spionaggio, fantascienza, fantasy, thriller, dramma, commedia;
- tono: leggero/ironico oppure cupo/drammatico;
- temi: identità, famiglia, politica, eroismo, multiverso;
- tecnologia e invenzioni;
- ambientazione terrestre o spaziale;
- animazione;
- formato: film o serie TV;
- personaggi e gruppi narrativi riconosciuti, come Tony Stark, Steve Rogers, Thor, Spider-Man, Wanda Maximoff, Loki, gli Avengers e altri.

Ogni caratteristica ha un peso specifico. Quando vengono rilevate più occorrenze nello stesso gruppo, il peso viene aumentato secondo la formula:

```text
peso_finale = min(peso_base × (1 + log2(numero_di_occorrente)), peso_base × 2.5)
```

Gli alias dei personaggi ricevono il valore fisso `1.8` quando presenti nei metadati del titolo. Il formato riceve un valore minimo di `0.35`, utile a distinguere film e serie senza introdurre segnali comuni nelle motivazioni.

Le funzioni di sincronizzazione ricreano o aggiornano i profili a ogni inizializzazione del database. L'operazione è idempotente e si basa sulla chiave primaria `film_id`.

### 9.3 Criteri di affinità

Il profilo personale è ottenuto sommando i vettori delle caratteristiche di tutti i titoli contrassegnati come visti dall'utente.

Per ogni candidato viene calcolata la **somma del prodotto** tra le caratteristiche comuni:

```text
dot(preferenze, candidato) = Σ(preferenza[k] × candidato[k])
```

L'affinità percentuale è la somma normalizzata tramite **coseno**:

```text
affinità = dot(preferenze, candidato) /
           (norma(preferenze) × norma(candidato))
```

Il risultato viene:

- limitato all'intervallo da 0 a 100;
- arrotondato al numero intero più vicino;
- salvato temporaneamente nell'oggetto candidato come percentuale;
- utilizzato per mostrare il grado di somiglianza con il profilo utente.

Sono esclusi:

- i titoli già contrassegnati come visti;
- i titoli con stato `prossima_uscita`;
- i titoli privi di caratteristiche comuni con il profilo;
- i titoli per i quali il valore finale di affinità è zero.

I risultati sono ordinati per:

1. affinità decrescente;
2. numero di caratteristiche condivise, escludendo dal conteggio il formato;
3. data di uscita crescente;
4. identificativo crescente.

Vengono restituiti al massimo sei titoli. Per ogni risultato vengono considerate al massimo tre caratteristiche condivise con maggiore peso combinato. Le motivazioni indicano in modo esplicito azione, personaggio, tema o altro elemento effettivamente presente sia nel profilo sia nel candidato.

### 9.4 Azione sulla watchlist

I candidati possono essere aggiunti alla watchlist personale tramite il form della pagina delle raccomandazioni. L'operazione salva il titolo per l'utente autenticato senza modificarne lo stato `visto`: il titolo viene quindi registrato con `visto = 0` e non influenza il profilo delle preferenze finché non viene contrassegnato come visto dal diario.

## 10. Struttura del database SQLite

Il database operativo è `db/mcu.db`. Le migrazioni vengono applicate sia da `db/init_db.js` sia dal modulo `db/database.js`, con funzionalità idempotenti che aggiornano lo schema senza cancellare i dati esistenti.

Il database abilita le chiavi esterne con `PRAGMA foreign_keys = ON` e usa WAL come journal mode nel caricamento applicativo.

### 10.1 Tabella `fasi`

| Colonna | Tipo | Vincoli / ruolo |
|---|---|---|
| `id` | INTEGER | Chiave primaria, auto-incrementale |
| `nome` | TEXT | Obbligatorio |
| `ordine` | INTEGER | Obbligatorio |

Contiene le sei Fasi e ne stabilisce la sequenza.

### 10.2 Tabella `film`

| Colonna | Tipo | Vincoli / ruolo |
|---|---|---|
| `id` | INTEGER | Chiave primaria, auto-incrementale |
| `titolo` | TEXT | Obbligatorio |
| `tipo` | TEXT | Obbligatorio, `CHECK ('film' oppure 'serie')`, valore predefinito `film` |
| `anno_uscita` | INTEGER | Anno di uscita |
| `data_uscita` | TEXT | Data in formato ISO |
| `sintesi` | TEXT | Sinossi del titolo |
| `regista` | TEXT | Regista o responsabile creativo indicato |
| `stato` | TEXT | Stato del titolo, incluso `uscito` o `prossima_uscita` |
| `nome_file_copertina` | TEXT | Nome del file nella cartella `copertine` |
| `fase_id` | INTEGER | Chiave esterna verso `fasi(id)` |
| `ordine_uscita` | INTEGER | Ordine di pubblicazione |
| `ordine_cronologico` | INTEGER | Ordine narrativo |
| `doodle_svg` | TEXT | Contenuto SVG associato al titolo |

Esiste un indice su `fase_id` e uno su `stato`.

**Relazione:** ogni riga di `film` appartiene a una sola riga di `fasi`; ogni Fase può comprendere molti titoli.

### 10.3 Tabella `journal`

| Colonna | Tipo | Vincoli / ruolo |
|---|---|---|
| `id` | INTEGER | Chiave primaria, auto-incrementale |
| `film_id` | INTEGER | Chiave esterna verso `film(id)`, univoca |
| `visto` | INTEGER | `CHECK (visto IN (0, 1))`, predefinito `1` |
| `voto` | INTEGER | `CHECK` da 1 a 5 |
| `note` | TEXT | Appunti legacy |
| `data_visione` | TEXT | Data ISO della visione |
| `doodle_svg` | TEXT | Illustrazione della voce |

È presente un indice sul campo `visto` e un indice univoco su `film_id`.

**Relazione:** ogni eventuale voce del diario legacy è collegata a un titolo. La relazione è uno-a-uno perché `film_id` è univoco. Poiché il diario legacy non possiede `user_id`, i suoi record non vengono attribuiti agli account.

### 10.4 Tabella `users`

| Colonna | Tipo | Vincoli / ruolo |
|---|---|---|
| `id` | INTEGER | Chiave primaria, auto-incrementale |
| `username` | TEXT | Obbligatorio, univoco, case-insensitive |
| `email` | TEXT | Obbligatorio, univoco, case-insensitive |
| `password_hash` | TEXT | Obbligatorio; contiene il digest `scrypt` |
| `created_at` | TEXT | Timestamp predefinito |

### 10.5 Tabella `sessions`

| Colonna | Tipo | Vincoli / ruolo |
|---|---|---|
| `id` | INTEGER | Chiave primaria, auto-incrementale |
| `user_id` | INTEGER | Chiave esterna verso `users(id)` |
| `token_hash` | TEXT | Hash SHA-256 del token, univoco |
| `csrf_token` | TEXT | Token CSRF della sessione |
| `expires_at` | TEXT | Scadenza della sessione |
| `created_at` | TEXT | Timestamp di creazione |

Sono presenti indici su `user_id` e `expires_at`.

**Relazione:** ogni sessione appartiene a un utente; un utente può possedere molte sessioni. La cancellazione dell'utente comporta la cancellazione delle relative sessioni tramite `ON DELETE CASCADE`.

### 10.6 Tabella `personal_watchlist`

| Colonna | Tipo | Vincoli / ruolo |
|---|---|---|
| `id` | INTEGER | Chiave primaria, auto-incrementale |
| `user_id` | INTEGER | Chiave esterna verso `users(id)` |
| `film_id` | INTEGER | Chiave esterna verso `film(id)` |
| `visto` | INTEGER | `CHECK (visto IN (0, 1))`, predefinito `0` |
| `voto` | INTEGER | `CHECK` da 1 a 5 oppure NULL |
| `note` | TEXT | Nota personale |
| `data_visione` | TEXT | Data ISO della visione |
| `doodle_svg` | TEXT | Illustrazione della voce |
| `updated_at` | TEXT | Timestamp dell'ultimo aggiornamento |

La coppia `(user_id, film_id)` è vincolata da `UNIQUE`. Sono presenti indici su `user_id` e `film_id`.

**Relazioni:**

- `users.id → personal_watchlist.user_id`;
- `film.id → personal_watchlist.film_id`;
- un utente può avere molte voci della propria watchlist;
- un titolo può comparire nelle watchlist di molti utenti;
- la relazione tra utenti e titoli è molti-a-molti implementata dalla tabella associativa `personal_watchlist`.

Entrambe le chiavi esterne utilizzano `ON DELETE CASCADE`.

### 10.7 Tabella `film_features`

| Colonna | Tipo | Vincoli / ruolo |
|---|---|---|
| `film_id` | INTEGER | Chiave primaria e chiave esterna verso `film(id)` |
| `features_json` | TEXT | Profilo JSON delle caratteristiche |
| `updated_at` | TEXT | Timestamp dell'aggiornamento |

Il vincolo `ON DELETE CASCADE` elimina il profilo quando viene eliminato il relativo titolo.

**Relazione:** ogni titolo può avere al massimo un profilo delle caratteristiche, quindi la relazione tra `film` e `film_features` è uno-a-uno.

## 11. Relazioni del modello

Le relazioni principali sono:

- `fasi 1:N film`;
- `film 1:1 journal` nel diario legacy;
- `users 1:N sessions`;
- `users 1:N personal_watchlist`;
- `film 1:N personal_watchlist`;
- `users N:M film` mediante `personal_watchlist`;
- `film 1:1 film_features`.

Questa struttura separa i dati del catalogo, i dati legacy e i dati personali associati agli account. La tabella `personal_watchlist` svolge una doppia funzione: contiene la watchlist e conserva i dati del diario personale di ciascun utente.

## 12. Installazione e avvio

### Requisiti

- Node.js 22 o superiore;
- npm;
- ambiente in grado di compilare `better-sqlite3`.

### Installazione

```bash
git clone <URL_DEL_REPOSITORY>
cd progetto_mcu
npm install
npm run init-db
```

`npm run init-db` crea o aggiorna `db/mcu.db`, popola il catalogo da `seed_data.json`, applica gli ordini e crea o aggiorna le tabelle, i profili e gli indici. Le migrazioni sono idempotenti e non eliminano account o watchlist esistenti.

### Avvio dell'applicazione

```bash
npm start
```

In alternativa è disponibile la modalità di sviluppo con riavvio automatico:

```bash
npm run dev
```

Aprire il browser all'indirizzo:

```text
http://localhost:3000
```

La porta può essere modificata impostando la variabile d'ambiente `PORT`.

```bash
PORT=4000 npm start
```

## 13. Test automatici

I test sono sviluppati con il runner nativo di Node.js e vengono avviati tramite:

```bash
npm test
```

La suite comprende test unitari e test di integrazione HTTP.

### Verifiche sugli account e sulle sessioni

Il file `test/accounts.test.js` verifica:

- inizializzazione dello schema senza cancellazione dei dati legacy;
- registrazione di un account;
- creazione della sessione;
- hashing della password;
- login con credenziali corrette;
- logout e revoca della sessione;
- validazione di username, email e password;
- duplicazione di username;
- autenticazione con password errata;
- protezione delle route `/journal` e `/consigliati`;
- isolamento delle watchlist tra utenti;
- rifiuto delle richieste POST prive di token CSRF.

Il file `test/accounts_unit.test.js` comprende verifiche aggiuntive dedicate agli account e alle funzioni di sicurezza.

### Verifiche sul sistema di raccomandazione

Il file `test/recommendations.test.js` verifica:

- creazione e persistenza dei profili dei titoli;
- ripetibilità della migrazione dei profili;
- estrazione delle caratteristiche;
- distinzione tra profili di utenti con preferenze diverse;
- presenza e intervallo delle percentuali di affinità;
- motivazioni coerenti con le caratteristiche;
- esclusione dei titoli già visti;
- esclusione dei titoli con stato `prossima_uscita`;
- limite massimo ai primi sei risultati;
- assenza di motivazioni generiche per profili privi di caratteristiche condivise.

Prima dell'avvio dei test di account viene eseguita l'inizializzazione reale del database locale mediante `node db/init_db.js`. Questo consente di verificare migrazioni e route utilizzando lo schema effettivamente previsto dal progetto.

## 14. Struttura delle directory

```text
app.js                 Configurazione Express e registrazione delle route
data/                  Dati integrativi delle piattaforme di visione
 db/                   Schema, migrazioni, dati degli ordini e raccomandazioni
 middleware/           Sessioni, cookie e protezione CSRF
 routes/               Route del catalogo, degli account e delle aree personali
 public/css/           Fogli di stile
 public/js/            Script browser
 seed_data.json        Catalogo iniziale di Fasi e titoli
 test/                 Test automatici
 views/                Template EJS
 copertine/            Copertine dei titoli
 titoli/               Documenti sorgente degli ordini e delle Fasi
```

## 15. Note operative

- SQLite locale: `db/mcu.db`.
- Il database viene creato con `npm run init-db` se non è ancora presente.
- Le migrazioni sono progettate per essere ripetute senza cancellare i dati esistenti.
- I dati del diario legacy vengono conservati separatamente dagli account.
- Le watchlist personali sono accessibili esclusivamente all'utente proprietario.
- Le raccomandazioni sono ricalcolate dal profilo dei titoli contrassegnati come visti.
