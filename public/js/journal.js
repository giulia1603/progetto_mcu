(() => {
  const view = document.querySelector('.journal-view');
  if (!view) return;

  const book = view.querySelector('.journal-book');
  const cover = view.querySelector('[data-journal-open]');
  const openButton = view.querySelector('.journal-btn--open');
  const closeButton = view.querySelector('.journal-btn--close');
  const hand = view.querySelector('.journal-hand');
  const homeLink = view.querySelector('[data-journal-home]');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobileQuery = window.matchMedia('(max-width: 767px)');

  // La barra di avanzamento riparte dall'ultimo valore visto in questa sessione
  // e si muove fluidamente verso il nuovo conteggio letto dal database.
  const track = view.querySelector('.journal-progress-track');
  const fill = view.querySelector('.journal-progress-fill');
  const target = track ? Number(track.getAttribute('aria-valuenow')) : NaN;
  let previous = 0;
  try {
    const saved = window.sessionStorage.getItem('mcuJournalProgress');
    if (saved !== null && Number.isFinite(Number(saved))) previous = Math.max(0, Number(saved));
  } catch (error) {
    previous = 0;
  }

  if (fill && Number.isFinite(target)) {
    if (!reduceMotion) {
      fill.style.transition = 'none';
      fill.style.width = `${previous}%`;
      void fill.offsetWidth;
    }
    view.classList.add('is-ready');
    requestAnimationFrame(() => {
      fill.style.transition = '';
      fill.style.width = `${target}%`;
    });
    try {
      window.sessionStorage.setItem('mcuJournalProgress', String(target));
    } catch (error) {
      // La memoria di sessione può essere bloccata: la barra funziona comunque.
    }
  } else {
    view.classList.add('is-ready');
  }

  let handTimer = null;
  function playHand() {
    if (!hand || reduceMotion) return;
    hand.classList.remove('is-animating');
    // Riavvia l'animazione anche se era già in corso.
    void hand.offsetWidth;
    hand.classList.add('is-animating');
    window.clearTimeout(handTimer);
    // L'apertura della copertina dura 1.02s, lo sfoglio 0.74s.
    const durata = view.classList.contains('is-turning') ? 760 : 1040;
    handTimer = window.setTimeout(() => hand.classList.remove('is-animating'), durata);
  }

  function stopTurn() {
    view.classList.remove('is-turning', 'is-turning-next', 'is-turning-prev');
    if (hand) hand.classList.remove('is-animating');
    window.clearTimeout(handTimer);
    sbloccaAltezza();
  }

  function apri() {
    if (view.classList.contains('is-open')) return;
    playHand();
    window.setTimeout(() => {
      view.classList.add('is-open');
      pianificaAdattamento();
      const select = view.querySelector('.journal-form select');
      if (select) select.focus({ preventScroll: true });
    }, reduceMotion ? 0 : 220);
  }

  function chiudi() {
    if (!view.classList.contains('is-open')) return;
    view.classList.remove('is-open');
    if (cover) cover.focus({ preventScroll: true });
  }

  if (cover) {
    cover.addEventListener('click', apri);
    cover.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        apri();
      }
    });
  }
  if (openButton) openButton.addEventListener('click', apri);
  if (closeButton) closeButton.addEventListener('click', chiudi);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') chiudi();
  });

  // ---------------------------------------------------------------
  // Sfoglio lato client: si scarica solo la nuova coppia di pagine,
  // si sostituiscono le due facciate e la finestra non si muove.
  // ---------------------------------------------------------------

  function coppiaCorrente() {
    return {
      left: view.querySelector('.journal-leaf--left:not(.journal-leaf--ghost)'),
      right: view.querySelector('.journal-leaf--right:not(.journal-leaf--ghost)')
    };
  }

  // Blocca dimensioni del taccuino per tutta la durata del cambio coppia:
  // nessun ricalcolo del layout può farlo collassare o cambiare misura.
  let altezzaBloccata = false;
  function bloccaAltezza() {
    if (!book || altezzaBloccata) return;
    const rect = book.getBoundingClientRect();
    if (!rect.height || !rect.width) return;
    book.style.width = `${rect.width}px`;
    book.style.height = `${rect.height}px`;
    book.style.minHeight = `${rect.height}px`;
    altezzaBloccata = true;
  }
  function sbloccaAltezza() {
    if (!book || !altezzaBloccata) return;
    book.style.width = '';
    book.style.height = '';
    book.style.minHeight = '';
    altezzaBloccata = false;
  }

  // Estrae la coppia dal documento scaricato senza toccare il DOM visibile.
  function estraiCoppia(doc) {
    const left = doc.querySelector('.journal-leaf--left');
    const right = doc.querySelector('.journal-leaf--right');
    if (!left || !right) return null;
    const nextView = doc.querySelector('.journal-view');
    const leggi = (leaf) => ({
      className: leaf.className,
      ariaLabel: leaf.getAttribute('aria-label') || '',
      html: leaf.innerHTML
    });
    return {
      left: leggi(left),
      right: leggi(right),
      page: nextView && nextView.dataset.page ? Number(nextView.dataset.page) : null,
      totalPages: nextView && nextView.dataset.totalPages ? Number(nextView.dataset.totalPages) : null
    };
  }

  function riempiFoglia(leaf, dati) {
    if (!leaf || !dati) return;
    leaf.className = dati.className;
    leaf.setAttribute('aria-label', dati.ariaLabel);
    leaf.innerHTML = dati.html;
  }

  // Installa la coppia preparata. Viene chiamata solo quando il contenuto
  // nuovo è coperto (mobile) o il foglio sta coprendo la pagina (desktop).
  function installaCoppia(pair) {
    const { left, right } = coppiaCorrente();
    if (!left || !right) return false;
    riempiFoglia(left, pair.left);
    riempiFoglia(right, pair.right);
    if (pair.page) view.dataset.page = String(pair.page);
    if (pair.totalPages) view.dataset.totalPages = String(pair.totalPages);
    aggiornaHome();
    left.scrollTop = 0;
    right.scrollTop = 0;
    adattaFogli();
    return true;
  }

  async function caricaDatiCoppia(url) {
    const response = await fetch(url, {
      credentials: 'same-origin',
      headers: { 'X-Requested-With': 'journal-page-turn' }
    });
    if (!response.ok) throw new Error(`Risposta ${response.status}`);
    const html = await response.text();
    return estraiCoppia(new DOMParser().parseFromString(html, 'text/html'));
  }

  function aggiornaStoria(url) {
    if (url === window.location.href) return;
    const current = new URL(window.location.href);
    const stato = { journalPage: true };
    // La prima apertura non deve creare una voce di cronologia in più.
    if (current.searchParams.has('pagina')) {
      window.history.pushState(stato, '', url);
    } else {
      window.history.replaceState(stato, '', url);
    }
  }

  // ---------------------------------------------------------------
  // Mobile: una sola facciata rigida per volta. La facciata sinistra
  // e quella destra scorrono orizzontalmente; il pager cambia faccia
  // e poi coppia, senza mai impilare le pagine in verticale.
  // ---------------------------------------------------------------

  let mobileFace = 'left';

  function pageCorrente() {
    return Math.max(1, Number(view.dataset.page) || 1);
  }

  function totalePagine() {
    return Math.max(1, Number(view.dataset.totalPages) || 1);
  }

  function aggiornaPagerMobile() {
    const prev = view.querySelector('[data-mobile-turn="prev"]');
    const next = view.querySelector('[data-mobile-turn="next"]');
    const page = pageCorrente();
    const total = totalePagine();

    if (prev) prev.disabled = mobileFace === 'left' && page <= 1;
    if (next) next.disabled = mobileFace === 'right' && page >= total;
  }

  // Il pulsante rapido ha senso solo quando il modulo non è già sotto gli occhi.
  function aggiornaHome() {
    if (!homeLink) return;
    homeLink.hidden = pageCorrente() <= 1;
  }

  // Le misure interne sono già fluide (em su base cqw). Se un contenuto
  // molto lungo supera comunque il foglio, riduciamo la base tipografica
  // finché entra: nessuna scrollbar interna, niente contenuto tagliato.
  function adattaFogli() {
    view.querySelectorAll('.journal-leaf:not(.journal-leaf--ghost)').forEach((leaf) => {
      const inner = leaf.querySelector('.journal-leaf-inner');
      if (!inner) return;
      inner.style.fontSize = '';
      const disponibile = leaf.clientHeight;
      if (!disponibile) return;
      let size = parseFloat(window.getComputedStyle(inner).fontSize);
      if (!Number.isFinite(size)) return;
      for (let passo = 0; passo < 6; passo++) {
        const altezza = inner.scrollHeight;
        if (altezza <= disponibile + 0.5) break;
        size = Math.max(5, size * (disponibile / altezza) * 0.99);
        inner.style.fontSize = `${size}px`;
      }
    });
  }

  let fitFrame = null;
  function pianificaAdattamento() {
    if (fitFrame) window.cancelAnimationFrame(fitFrame);
    fitFrame = window.requestAnimationFrame(() => {
      fitFrame = null;
      adattaFogli();
    });
  }

  function setFace(face, opzioni = {}) {
    mobileFace = face === 'right' ? 'right' : 'left';
    const attivaDestra = mobileFace === 'right';
    const { left, right } = coppiaCorrente();
    const foglie = [left, right].filter(Boolean);

    if (opzioni.instant) {
      foglie.forEach((leaf) => { leaf.style.transition = 'none'; });
      view.classList.toggle('is-face-right', attivaDestra);
      void view.offsetWidth;
      foglie.forEach((leaf) => { leaf.style.transition = ''; });
    } else {
      view.classList.toggle('is-face-right', attivaDestra);
    }

    if (opzioni.resetScroll !== false) {
      const foglia = attivaDestra ? right : left;
      if (foglia) foglia.scrollTop = 0;
    }

    aggiornaPagerMobile();
  }

  function cambiaFacciata(direzione) {
    if (!mobileQuery.matches || view.classList.contains('is-turning')) return;
    const page = pageCorrente();
    const total = totalePagine();

    if (direzione === 'next') {
      if (mobileFace === 'left') {
        setFace('right');
        return;
      }
      if (page < total) {
        const link = view.querySelector('a[data-page-turn="next"]');
        if (link) gira(link, 'left');
      }
      return;
    }

    if (mobileFace === 'right') {
      setFace('left');
      return;
    }
    if (page > 1) {
      const link = view.querySelector('a[data-page-turn="prev"]');
      if (link) gira(link, 'right');
    }
  }

  function inizializzaMobile() {
    if (mobileQuery.matches) {
      setFace('left', { instant: true });
    } else {
      mobileFace = 'left';
      view.classList.remove('is-face-right');
      aggiornaPagerMobile();
    }
  }

  if (mobileQuery.addEventListener) {
    mobileQuery.addEventListener('change', inizializzaMobile);
  } else {
    mobileQuery.addListener(inizializzaMobile);
  }
  inizializzaMobile();
  aggiornaHome();
  pianificaAdattamento();

  window.addEventListener('resize', pianificaAdattamento);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(pianificaAdattamento);
  }

  // Cambio coppia su schermo stretto: la facciata uscente resta visibile
  // come "fantasma" sopra il foglio, la nuova coppia viene montata e misurata
  // sotto di essa, poi la facciata entrante scorre con la stessa curva e gli
  // stessi 420 ms del passaggio tra le due facciate della stessa coppia.
  async function cambiaCoppiaMobile(pair, faceAfter) {
    const spread = view.querySelector('.journal-spread');
    const { left, right } = coppiaCorrente();
    const visible = mobileFace === 'right' ? right : left;

    if (!spread || !visible) {
      installaCoppia(pair);
      setFace(faceAfter, { instant: true });
      return;
    }

    const target = Number(pair.page);
    const direzione = Number.isFinite(target) && target < pageCorrente() ? 'prev' : 'next';
    const uscita = direzione === 'next' ? -100 : 100;
    const ingresso = direzione === 'next' ? 100 : -100;

    view.classList.add('is-turning');
    bloccaAltezza();

    // Copia della pagina che l'utente sta guardando: è sempre lei, sopra il
    // foglio, per tutta la transizione. Non si svuota né si nasconde nulla.
    const ghost = visible.cloneNode(true);
    ghost.classList.add('journal-leaf--ghost');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.setAttribute('inert', '');
    ghost.removeAttribute('tabindex');
    ghost.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    ghost.querySelectorAll('input, select, textarea, button, a').forEach((el) => {
      el.setAttribute('tabindex', '-1');
    });
    spread.appendChild(ghost);

    // La nuova coppia è già nel DOM e già misurata prima che parta
    // l'animazione: niente fotogrammi vuoti e niente salti di layout.
    installaCoppia(pair);
    setFace(faceAfter, { instant: true });

    if (reduceMotion) {
      ghost.remove();
      view.classList.remove('is-turning');
      sbloccaAltezza();
      return;
    }

    const incoming = faceAfter === 'right' ? right : left;
    const timing = {
      duration: 420,
      easing: 'cubic-bezier(0.22, 0.68, 0.28, 1)',
      fill: 'both'
    };
    const animUscita = ghost.animate(
      [{ transform: 'translateX(0)' }, { transform: `translateX(${uscita}%)` }],
      timing
    );
    const animIngresso = incoming.animate(
      [{ transform: `translateX(${ingresso}%)` }, { transform: 'translateX(0)' }],
      timing
    );

    try {
      await Promise.all([animUscita.finished, animIngresso.finished]);
    } catch (error) {
      // Se un'altra navigazione annulla l'animazione, il DOM è già coerente.
    }

    animUscita.cancel();
    animIngresso.cancel();
    ghost.remove();
    view.classList.remove('is-turning');
    sbloccaAltezza();
    aggiornaPagerMobile();
    pianificaAdattamento();
  }

  let staCaricando = false;

  async function gira(link, faceAfter) {
    if (staCaricando || view.classList.contains('is-turning')) return;
    staCaricando = true;
    try {
      const url = new URL(link.getAttribute('href'), window.location.href).href;
      const direzione = link.dataset.pageTurn === 'prev' ? 'prev' : 'next';

      // Il documento della nuova coppia arriva prima che parta qualsiasi
      // animazione: il contenuto è pronto e misurato quando serve.
      let pair;
      try {
        pair = await caricaDatiCoppia(url);
        if (!pair) throw new Error('Coppia non trovata');
      } catch (error) {
        window.location.href = url;
        return;
      }

      aggiornaStoria(url);

      if (mobileQuery.matches && faceAfter) {
        await cambiaCoppiaMobile(pair, faceAfter);
        return;
      }

      if (reduceMotion) {
        installaCoppia(pair);
        return;
      }

      bloccaAltezza();
      view.classList.add('is-turning', `is-turning-${direzione}`);
      playHand();

      // Il contenuto cambia a metà del volteggio, quando il foglio copre la pagina.
      await new Promise((resolve) => window.setTimeout(resolve, 320));
      installaCoppia(pair);
      window.setTimeout(stopTurn, 440);
    } finally {
      staCaricando = false;
    }
  }

  view.addEventListener('click', (event) => {
    const mobileButton = event.target.closest && event.target.closest('[data-mobile-turn]');
    if (mobileButton) {
      event.preventDefault();
      if (!mobileButton.disabled) cambiaFacciata(mobileButton.dataset.mobileTurn);
      return;
    }

    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest && event.target.closest('a[data-page-turn]');
    if (!link || !view.contains(link)) return;
    event.preventDefault();
    // Da mobile "Torna alla prima pagina" deve mostrare il modulo, cioè la facciata sinistra.
    gira(link, link.hasAttribute('data-journal-home') ? 'left' : undefined);
  });

  // Swipe orizzontale sulle facciate, senza mai bloccare lo scroll verticale.
  let touchStart = null;
  view.addEventListener('touchstart', (event) => {
    if (!mobileQuery.matches || event.touches.length !== 1) {
      touchStart = null;
      return;
    }
    touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }, { passive: true });

  view.addEventListener('touchend', (event) => {
    if (!touchStart || !mobileQuery.matches) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.x;
    const dy = touch.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      cambiaFacciata(dx < 0 ? 'next' : 'prev');
    }
  }, { passive: true });

  window.addEventListener('popstate', async () => {
    if (!view.classList.contains('is-open')) return;
    try {
      const pair = await caricaDatiCoppia(window.location.href);
      if (pair) {
        installaCoppia(pair);
        if (mobileQuery.matches) setFace('left', { instant: true });
      }
    } catch (error) {
      // Se la richiesta fallisce, la coppia già visibile resta leggibile.
    }
  });

  // Stelle del voto: accende tutte le stelle fino al valore scelto.
  // Le pagine vengono sostituite, quindi si usa la delega degli eventi.
  view.addEventListener('change', (event) => {
    const input = event.target;
    if (!input.matches || !input.matches('.journal-star input')) return;
    const group = input.closest('.journal-stars');
    if (!group) return;
    const value = Number(input.value);
    group.querySelectorAll('.journal-star').forEach((star) => {
      star.classList.toggle('is-on', Number(star.dataset.value) <= value);
    });
  });

  // Conferma leggibile prima di eliminare una pagina.
  view.addEventListener('submit', (event) => {
    const form = event.target;
    if (!form.matches || !form.matches('[data-confirm-delete]')) return;
    if (!window.confirm('Eliminare questa pagina dal diario? L’operazione non può essere annullata.')) {
      event.preventDefault();
    }
  });
})();
