(() => {
  'use strict';

  // Selezione editoriale dei progetti MCU delle Fasi 4-6, ordinata per data di uscita.
  // Le date dei titoli non ancora distribuiti possono cambiare.
  const titles = [
    { title: 'WandaVision', format: 'Serie TV', phase: 'Fase 4', date: 'Gennaio 2021', importance: 'Essenziale', link: 'Introduce la magia del caos, Wanda e Visione; prepara gli eventi multiversali successivi.' },
    { title: 'The Falcon and the Winter Soldier', format: 'Serie TV', phase: 'Fase 4', date: 'Marzo 2021', importance: 'Consigliato', link: 'Ridefinisce il ruolo di Captain America e introduce il contesto dei futuri Nuovi Avengers.' },
    { title: 'Loki (Stagione 1)', format: 'Serie TV', phase: 'Fase 4', date: 'Giugno 2021', importance: 'Essenziale', link: 'Fondamentale per TVA, varianti e ramificazioni del multiverso.' },
    { title: 'Black Widow', format: 'Film', phase: 'Fase 4', date: 'Luglio 2021', importance: 'Consigliato', link: 'Presenta Yelena Belova, importante per la nuova generazione di Avengers.' },
    { title: 'What If...? (Stagione 1)', format: 'Serie animata', phase: 'Fase 4', date: 'Agosto 2021', importance: 'Importante', link: 'Esplora universi alternativi e varianti, utili per il contesto multiversale.' },
    { title: 'Shang-Chi e la leggenda dei Dieci Anelli', format: 'Film', phase: 'Fase 4', date: 'Settembre 2021', importance: 'Consigliato', link: 'Introduce Shang-Chi, possibile alleato dei Nuovi Avengers.' },
    { title: 'Eternals', format: 'Film', phase: 'Fase 4', date: 'Novembre 2021', importance: 'Consigliato', link: 'Amplia la cosmologia MCU; collegamento indiretto alla saga principale.' },
    { title: 'Hawkeye', format: 'Serie TV', phase: 'Fase 4', date: 'Novembre 2021', importance: 'Importante', link: 'Introduce Kate Bishop e consolida i personaggi destinati alla nuova squadra.' },
    { title: 'Spider-Man: No Way Home', format: 'Film', phase: 'Fase 4', date: 'Dicembre 2021', importance: 'Essenziale', link: 'Evento multiversale con varianti e personaggi provenienti da altri universi.' },
    { title: 'Moon Knight', format: 'Serie TV', phase: 'Fase 4', date: 'Marzo 2022', importance: 'Consigliato', link: 'Aggiunge personaggi e mitologia soprannaturale; legame multiversale limitato.' },
    { title: 'Doctor Strange nel Multiverso della Follia', format: 'Film', phase: 'Fase 4', date: 'Maggio 2022', importance: 'Essenziale', link: 'Tratta varianti, incursioni e conseguenze dell attraversamento tra universi.' },
    { title: 'Ms. Marvel', format: 'Serie TV', phase: 'Fase 4', date: 'Giugno 2022', importance: 'Fondamentale', link: 'Introduce Kamala Khan e un nuovo gruppo di eroi; prepara The Marvels.' },
    { title: 'Thor: Love and Thunder', format: 'Film', phase: 'Fase 4', date: 'Luglio 2022', importance: 'Consigliato', link: 'Prosegue la storia di Thor e amplia il panorama cosmico.' },
    { title: 'I Am Groot (Stagione 1)', format: 'Serie animata', phase: 'Fase 4', date: 'Agosto 2022', importance: 'Consigliato', link: 'Cortometraggi leggeri ambientati nel mondo dei Guardiani; non essenziali per la trama.' },
    { title: 'She-Hulk: Attorney at Law', format: 'Serie TV', phase: 'Fase 4', date: 'Agosto 2022', importance: 'Consigliato', link: 'Introduce Jennifer Walters e contiene riferimenti alla continuità MCU.' },
    { title: 'Werewolf by Night', format: 'Speciale TV', phase: 'Fase 4', date: 'Ottobre 2022', importance: 'Consigliato', link: 'Speciale horror che introduce il lato soprannaturale dell MCU.' },
    { title: 'Black Panther: Wakanda Forever', format: 'Film', phase: 'Fase 4', date: 'Novembre 2022', importance: 'Importante', link: 'Introduce Namor e prepara l ingresso dei Fantastici Quattro tramite il contesto geopolitico e scientifico.' },
    { title: 'Guardiani della Galassia Holiday Special', format: 'Speciale TV', phase: 'Fase 4', date: 'Novembre 2022', importance: 'Consigliato', link: 'Completa il percorso dei Guardiani prima del terzo film.' },
    { title: 'Ant-Man and the Wasp: Quantumania', format: 'Film', phase: 'Fase 5', date: 'Febbraio 2023', importance: 'Fondamentale', link: 'Introduce Kang e la minaccia multiversale al centro della saga.' },
    { title: 'Guardiani della Galassia Vol. 3', format: 'Film', phase: 'Fase 5', date: 'Maggio 2023', importance: 'Consigliato', link: 'Conclude l arco narrativo dei Guardiani, senza essere centrale per le incursioni.' },
    { title: 'Secret Invasion', format: 'Serie TV', phase: 'Fase 5', date: 'Giugno 2023', importance: 'Consigliato', link: 'Sviluppa il conflitto Skrull e il quadro terrestre dei futuri team.' },
    { title: 'I Am Groot (Stagione 2)', format: 'Serie animata', phase: 'Fase 5', date: 'Settembre 2023', importance: 'Consigliato', link: 'Seconda raccolta di cortometraggi, non necessaria per la trama principale.' },
    { title: 'Loki (Stagione 2)', format: 'Serie TV', phase: 'Fase 5', date: 'Ottobre 2023', importance: 'Essenziale', link: 'Determina l assetto delle linee temporali e il futuro del multiverso.' },
    { title: 'The Marvels', format: 'Film', phase: 'Fase 5', date: 'Novembre 2023', importance: 'Fondamentale', link: 'Riunisce Carol, Monica e Kamala e mostra una frattura tra universi, collegata alle incursioni.' },
    { title: 'What If...? (Stagione 2)', format: 'Serie animata', phase: 'Fase 5', date: 'Dicembre 2023', importance: 'Importante', link: 'Approfondisce realtà alternative e personaggi multiversali.' },
    { title: 'Echo', format: 'Serie TV', phase: 'Fase 5', date: 'Gennaio 2024', importance: 'Consigliato', link: 'Prosegue la trama di Kingpin e dei personaggi urbani, rilevante per i Nuovi Avengers.' },
    { title: 'Deadpool & Wolverine', format: 'Film', phase: 'Fase 5', date: 'Luglio 2024', importance: 'Essenziale', link: 'Collega MCU, TVA e universo Fox; introduce direttamente personaggi e varianti X-Men.' },
    { title: 'Agatha All Along', format: 'Serie TV', phase: 'Fase 5', date: 'Settembre 2024', importance: 'Importante', link: 'Continua la storia di Agatha e amplia la componente magica e multiversale.' },
    { title: 'What If...? (Stagione 3)', format: 'Serie animata', phase: 'Fase 5', date: 'Dicembre 2024', importance: 'Importante', link: 'Ulteriori scenari alternativi; approfondimento del multiverso animato.' },
    { title: 'Il vostro amichevole Spider-Man di quartiere (Stagione 1)', format: 'Serie animata', phase: 'Fase 5', date: 'Gennaio 2025', importance: 'Consigliato', link: 'Racconta una realtà alternativa, ma non è indispensabile per la continuità principale.' },
    { title: 'Captain America: Brave New World', format: 'Film', phase: 'Fase 5', date: 'Febbraio 2025', importance: 'Fondamentale', link: 'Consolida Sam Wilson come Captain America e il contesto della nuova squadra.' },
    { title: 'Daredevil: Born Again (Stagione 1)', format: 'Serie TV', phase: 'Fase 5', date: 'Marzo 2025', importance: 'Consigliato', link: 'Prosegue il filone urbano e i personaggi legati a New York.' },
    { title: 'Thunderbolts*', format: 'Film', phase: 'Fase 5', date: 'Maggio 2025', importance: 'Fondamentale', link: 'Presenta una squadra centrale per la direzione dei Nuovi Avengers.' },
    { title: 'Ironheart', format: 'Serie TV', phase: 'Fase 5', date: 'Giugno 2025', importance: 'Consigliato', link: 'Introduce Riri Williams e sviluppa il versante tecnologico e i giovani eroi.' },
    { title: 'I Fantastici Quattro: Gli Inizi', format: 'Film', phase: 'Fase 6', date: 'Luglio 2025', importance: 'Essenziale', link: 'Introduce i Fantastici Quattro e una realtà alternativa, elementi cruciali per Doomsday e Secret Wars.' },
    { title: 'Eyes of Wakanda', format: 'Serie animata', phase: 'Fase 6', date: 'Agosto 2025', importance: 'Consigliato', link: 'Antologia storica sul Wakanda; collegamento indiretto alla trama multiversale.' },
    { title: 'Marvel Zombies', format: 'Serie animata', phase: 'Fase 6', date: 'Settembre 2025', importance: 'Consigliato', link: 'Storia ambientata in una realtà alternativa; non essenziale alla continuità live action.' },
    { title: 'Wonder Man', format: 'Serie TV', phase: 'Fase 6', date: 'Gennaio 2026', importance: 'Importante', link: 'Amplia il gruppo di personaggi e il lato meta-cinematografico del MCU.' },
    { title: 'Daredevil: Born Again (Stagione 2)', format: 'Serie TV', phase: 'Fase 6', date: 'Marzo 2026', importance: 'Consigliato', link: 'Prosegue la storia urbana di Daredevil; legame indiretto con la saga multiversale.' },
    { title: 'Spider-Man: Brand New Day', format: 'Film', phase: 'Fase 6', date: 'Luglio 2026', importance: 'Fondamentale', link: 'Prosegue la storia di Peter dopo No Way Home e prepara i futuri eventi corali.' },
    { title: 'VisionQuest', format: 'Serie TV', phase: 'Fase 6', date: 'Ottobre 2026', importance: 'Importante', link: 'Riprende il percorso di Visione e le conseguenze di WandaVision.' },
    { title: 'Avengers: Doomsday', format: 'Film', phase: 'Fase 6', date: 'Dicembre 2026', importance: 'Essenziale', link: 'Evento corale con i Fantastici Quattro e gli Avengers; prepara il conflitto multiversale di Secret Wars.' }
  ];

  const dialog = document.querySelector('.propedeutici-dialog');
  if (!dialog) return;

  const titleHeading = dialog.querySelector('#propedeutici-title');
  const rows = dialog.querySelector('.propedeutici-rows');
  const filter = dialog.querySelector('.propedeutici-filter');
  const count = dialog.querySelector('.propedeutici-count');
  const closeButton = dialog.querySelector('.propedeutici-close');

  function render() {
    const visible = filter.value === 'all'
      ? titles
      : titles.filter((item) => item.importance === 'Essenziale' || item.importance === 'Fondamentale');
    rows.replaceChildren();
    visible.forEach((item, index) => {
      const tr = document.createElement('tr');
      [String(index + 1).padStart(2, '0'), item.title, item.format, item.phase, item.date, item.importance, item.link].forEach((value, cellIndex) => {
        const cell = document.createElement('td');
        if (cellIndex === 5) {
          const badge = document.createElement('span');
          badge.className = 'propedeutici-importance';
          badge.textContent = value;
          cell.append(badge);
        } else {
          cell.textContent = value;
        }
        tr.append(cell);
      });
      rows.append(tr);
    });
    count.textContent = `${visible.length} titoli mostrati · ordine di uscita`;
  }

  document.querySelectorAll('[data-propedeutici]').forEach((button) => {
    button.addEventListener('click', () => {
      titleHeading.textContent = `Da vedere prima di ${button.dataset.propedeutici}`;
      filter.value = 'essential';
      render();
      dialog.showModal();
      closeButton.focus();
    });
  });

  filter.addEventListener('change', render);
  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    const lastTrigger = document.querySelector(`[data-propedeutici="${CSS.escape(titleHeading.textContent.replace('Da vedere prima di ', ''))}"]`);
    if (lastTrigger) lastTrigger.focus();
  });
  render();
})();
