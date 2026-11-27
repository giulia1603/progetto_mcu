# MCU Hub

**Tutto sul Marvel Cinematic Universe**

Web application per l'esame di **Basi di Dati**: catalogo dei 61 titoli del Marvel Cinematic Universe
(40 film e 21 serie TV), suddivisi nelle 6 Fasi ufficiali, con schede di dettaglio, date di uscita,
registi o creatori e sintesi.

---

## Stack tecnologico

| Livello | Tecnologia |
|---|---|
| Server | Node.js + Express |
| Template engine | EJS |
| Database | SQLite (`better-sqlite3`) |
| Stile | CSS custom, tema scuro responsive |

Nessun framework frontend e nessun servizio esterno: il sito funziona interamente in locale.

---

## Avvio del sito

Requisiti: **Node.js 22 o superiore** (testato con Node 26) e npm.

Aprire un terminale nella cartella del progetto ed eseguire, nell'ordine:

```bash
npm install
npm run init-db
npm start
```

Poi aprire il browser su:

```
http://localhost:3000
```

Per fermare il server: `Ctrl + C`.

### Comandi utili

| Comando | Descrizione |
|---|---|
| `npm install` | Installa le dipendenze (Express, EJS, better-sqlite3) |
| `npm run init-db` | Ricrea `db/mcu.db` e lo popola leggendo `seed_data.json` |
| `npm start` | Avvia il sito su `http://localhost:3000` |
| `npm run dev` | Avvia il sito con riavvio automatico a ogni modifica |

> **Nota Windows:** se `npm` non viene riconosciuto, chiudere e riaprire il terminale. In alternativa
> usare il percorso completo, ad esempio:
> `& "C:\Program Files\nodejs\npm.cmd" install` (e così via per gli altri comandi).
>
> Prima di rieseguire `npm run init-db`, fermare il server con `Ctrl + C`.

Per usare una porta diversa: `set PORT=4000 && npm start` (PowerShell: `$env:PORT=4000; npm start`).

---

## Struttura del progetto

```
progetto_mcu/
├── app.js                  # configurazione Express, statici, 404 e gestione errori
├── package.json
├── seed_data.json          # dataset completo (61 titoli + 6 fasi) verificato e modificabile
├── db/
│   ├── database.js         # connessione SQLite condivisa
│   ├── init_db.js          # creazione tabelle, validazione e seed
│   └── mcu.db              # database generato (non modificare a mano)
├── routes/
│   └── films.js            # query SQL e logica delle pagine
├── views/
│   ├── home.ejs            # home: prossime uscite + catalogo completo diviso per fase
│   ├── film.ejs            # pagina di dettaglio
│   ├── 404.ejs             # pagina di errore
│   └── partials/
│       ├── header.ejs
│       ├── footer.ejs
│       └── card.ejs        # scheda film riutilizzabile
├── public/
│   └── css/style.css
├── copertine/              # immagini delle copertine (cartella statica /copertine)
└── titoli/                 # documento fornito con l'elenco di film e serie TV
```

---

## Database

Il database viene creato da `db/init_db.js` leggendo `seed_data.json`.

### Tabella `fasi`

| Colonna | Tipo | Vincoli |
|---|---|---|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT |
| `nome` | TEXT | NOT NULL |
| `ordine` | INTEGER | NOT NULL |

### Tabella `film`

| Colonna | Tipo | Vincoli |
|---|---|---|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT |
| `titolo` | TEXT | NOT NULL |
| `tipo` | TEXT | NOT NULL, CHECK (`film`, `serie`) |
| `anno_uscita` | INTEGER | |
| `data_uscita` | TEXT | formato `AAAA-MM-GG` |
| `sintesi` | TEXT | |
| `regista` | TEXT | |
| `stato` | TEXT | NOT NULL, CHECK (`uscito`, `prossima_uscita`) |
| `nome_file_copertina` | TEXT | es. `iron-man.jpg` |
| `fase_id` | INTEGER | FOREIGN KEY → `fasi(id)` |

La home usa una `JOIN` tra `film` e `fasi` per raggruppare i titoli per Fase e ordinare il risultato
con `fasi.ordine` e `film.data_uscita`.

Stato attuale del catalogo: **61 titoli** (40 film, 21 serie TV; 59 usciti, 2 in arrivo), **6 fasi**.

---

## Pagine

- `/` — Home con riquadro **Prossime Uscite** in alto a destra e catalogo completo
  (**Tutti i titoli**, usciti e in arrivo) raggruppato per Fase.
- `/prossime-uscite` — Pagina dedicata ai soli titoli ancora in arrivo.
- `/film/:id` — Dettaglio del titolo: copertina, titolo, tipo, Fase, stato, data di uscita, regia o creazione e sintesi.
- Pagina 404 personalizzata per titoli o URL inesistenti.

Se nella cartella `copertine` manca l'immagine attesa, la scheda mostra automaticamente un
placeholder grafico con il titolo: non vengono mai mostrate immagini rotte.

---

## Copertine: nomi file attesi

Inserire le immagini nella cartella **`copertine/`** (tutto minuscolo) usando esattamente questi nomi.
Sono tutti in formato `.jpg` e derivano dal titolo: minuscolo, spazi in trattini,
punteggiatura rimossa.

### Fase 1

| Titolo | Nome file |
|---|---|
| Iron Man | `iron-man.jpg` |
| L'incredibile Hulk | `lincredibile-hulk.jpg` |
| Iron Man 2 | `iron-man-2.jpg` |
| Thor | `thor.jpg` |
| Captain America: Il primo Vendicatore | `captain-america-il-primo-vendicatore.jpg` |
| The Avengers | `the-avengers.jpg` |

### Fase 2

| Titolo | Nome file |
|---|---|
| Iron Man 3 | `iron-man-3.jpg` |
| Thor: The Dark World | `thor-the-dark-world.jpg` |
| Captain America: The Winter Soldier | `captain-america-the-winter-soldier.jpg` |
| Guardiani della Galassia | `guardiani-della-galassia.jpg` |
| Avengers: Age of Ultron | `avengers-age-of-ultron.jpg` |
| Ant-Man | `ant-man.jpg` |

### Fase 3

| Titolo | Nome file |
|---|---|
| Captain America: Civil War | `captain-america-civil-war.jpg` |
| Doctor Strange | `doctor-strange.jpg` |
| Guardiani della Galassia Vol. 2 | `guardiani-della-galassia-vol-2.jpg` |
| Spider-Man: Homecoming | `spider-man-homecoming.jpg` |
| Thor: Ragnarok | `thor-ragnarok.jpg` |
| Black Panther | `black-panther.jpg` |
| Avengers: Infinity War | `avengers-infinity-war.jpg` |
| Ant-Man and the Wasp | `ant-man-and-the-wasp.jpg` |
| Captain Marvel | `captain-marvel.jpg` |
| Avengers: Endgame | `avengers-endgame.jpg` |
| Spider-Man: Far From Home | `spider-man-far-from-home.jpg` |

### Fase 4

| Titolo | Nome file |
|---|---|
| WandaVision | `wandavision.jpg` |
| The Falcon and the Winter Soldier | `the-falcon-and-the-winter-soldier.jpg` |
| Loki (Stagione 1) | `loki-stagione-1.jpg` |
| What If...? (Stagione 1) | `what-if-stagione-1.jpg` |
| Black Widow | `black-widow.jpg` |
| Shang-Chi e la leggenda dei Dieci Anelli | `shang-chi-e-la-leggenda-dei-dieci-anelli.jpg` |
| Eternals | `eternals.jpg` |
| Hawkeye | `hawkeye.jpg` |
| Spider-Man: No Way Home | `spider-man-no-way-home.jpg` |
| Moon Knight | `moon-knight.jpg` |
| Doctor Strange nel Multiverso della Follia | `doctor-strange-nel-multiverso-della-follia.jpg` |
| Ms. Marvel | `ms-marvel.jpg` |
| Thor: Love and Thunder | `thor-love-and-thunder.jpg` |
| She-Hulk: Attorney at Law | `she-hulk-attorney-at-law.jpg` |
| Black Panther: Wakanda Forever | `black-panther-wakanda-forever.jpg` |

### Fase 5

| Titolo | Nome file |
|---|---|
| Ant-Man and the Wasp: Quantumania | `ant-man-and-the-wasp-quantumania.jpg` |
| Guardiani della Galassia Vol. 3 | `guardiani-della-galassia-vol-3.jpg` |
| Secret Invasion | `secret-invasion.jpg` |
| Loki (Stagione 2) | `loki-stagione-2.jpg` |
| The Marvels | `the-marvels.jpg` |
| What If...? (Stagione 2) | `what-if-stagione-2.jpg` |
| Echo | `echo.jpg` |
| What If...? (Stagione 3) | `what-if-stagione-3.jpg` |
| Agatha All Along | `agatha-all-along.jpg` |
| Il vostro amichevole Spider-Man di quartiere (Stagione 1) | `il-vostro-amichevole-spider-man-di-quartiere-stagione-1.jpg` |
| Captain America: Brave New World | `captain-america-brave-new-world.jpg` |
| Daredevil: Born Again (Stagione 1) | `daredevil-born-again-stagione-1.jpg` |
| Thunderbolts | `thunderbolts.jpg` |
| Ironheart | `ironheart.jpg` |
| Deadpool & Wolverine | `deadpool-wolverine.jpg` |

### Fase 6

| Titolo | Nome file |
|---|---|
| I Fantastici Quattro: Gli Inizi | `i-fantastici-quattro-gli-inizi.jpg` |
| Eyes of Wakanda | `eyes-of-wakanda.jpg` |
| Marvel Zombies | `marvel-zombies.jpg` |
| Wonder Man | `wonder-man.jpg` |
| Spider-Man: Brand New Day | `spider-man-brand-new-day.jpg` |
| VisionQuest | `visionquest.jpg` |
| Avengers: Doomsday | `avengers-doomsday.jpg` |
| Avengers: Secret Wars | `avengers-secret-wars.jpg` |

### Elenco rapido (copia-incolla)

```text
iron-man.jpg
lincredibile-hulk.jpg
iron-man-2.jpg
thor.jpg
captain-america-il-primo-vendicatore.jpg
the-avengers.jpg
iron-man-3.jpg
thor-the-dark-world.jpg
captain-america-the-winter-soldier.jpg
guardiani-della-galassia.jpg
avengers-age-of-ultron.jpg
ant-man.jpg
captain-america-civil-war.jpg
doctor-strange.jpg
guardiani-della-galassia-vol-2.jpg
spider-man-homecoming.jpg
thor-ragnarok.jpg
black-panther.jpg
avengers-infinity-war.jpg
ant-man-and-the-wasp.jpg
captain-marvel.jpg
avengers-endgame.jpg
spider-man-far-from-home.jpg
wandavision.jpg
the-falcon-and-the-winter-soldier.jpg
loki-stagione-1.jpg
what-if-stagione-1.jpg
black-widow.jpg
shang-chi-e-la-leggenda-dei-dieci-anelli.jpg
eternals.jpg
hawkeye.jpg
spider-man-no-way-home.jpg
moon-knight.jpg
doctor-strange-nel-multiverso-della-follia.jpg
ms-marvel.jpg
thor-love-and-thunder.jpg
she-hulk-attorney-at-law.jpg
black-panther-wakanda-forever.jpg
ant-man-and-the-wasp-quantumania.jpg
guardiani-della-galassia-vol-3.jpg
secret-invasion.jpg
loki-stagione-2.jpg
the-marvels.jpg
what-if-stagione-2.jpg
echo.jpg
what-if-stagione-3.jpg
agatha-all-along.jpg
il-vostro-amichevole-spider-man-di-quartiere-stagione-1.jpg
captain-america-brave-new-world.jpg
daredevil-born-again-stagione-1.jpg
thunderbolts.jpg
ironheart.jpg
deadpool-wolverine.jpg
i-fantastici-quattro-gli-inizi.jpg
eyes-of-wakanda.jpg
marvel-zombies.jpg
wonder-man.jpg
spider-man-brand-new-day.jpg
visionquest.jpg
avengers-doomsday.jpg
avengers-secret-wars.jpg
```

> Se un'immagine ha un'estensione diversa (`.png`, `.webp`), convertirla in `.jpg` oppure aggiornare
> il campo `nome_file_copertina` in `seed_data.json` e rieseguire `npm run init-db`.

---

## Dati e fonti

L'elenco dei titoli e la suddivisione in Fasi derivano dal documento presente in `titoli/`.
Date di uscita, registi, stati e sintesi sono stati completati e verificati consultando fonti
ufficiali e attendibili: sito Marvel, Disney Italia, IMDb, comunicati Marvel Studios/Disney e
Wikipedia italiana (per le date di uscita italiane).

Le date dei film si riferiscono all'**uscita italiana al cinema**; quelle delle serie TV alla
**prima messa in onda su Disney+**. I due titoli ancora da uscire sono:

- **Avengers: Doomsday** — 16 dicembre 2026
- **Avengers: Secret Wars** — 17 dicembre 2027

### Aggiornare il catalogo

La cartella `titoli/` è la fonte del dataset. Ogni volta che il documento PDF viene aggiornato
(titoli, fasi, stati o date), occorre:

1. aggiornare `seed_data.json` con i nuovi dati (mantenendo i metadati già verificati);
2. aggiornare i campi `meta.data_generazione` e `meta.sorgente`;
3. rieseguire `npm run init-db` per ricreare `db/mcu.db`.

Per aggiornare un singolo titolo è sufficiente modificare `seed_data.json` e rieseguire `npm run init-db`.
