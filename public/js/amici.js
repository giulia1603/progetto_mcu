/**
 * Amici & Serata MCU
 * - Party Shuffle: chiede al server i titoli compatibili con i gusti del gruppo,
 *   anima una roulette di locandine e rivela il Film della Serata.
 * - Mjolnir: dispone i partecipanti lungo l'arena, fa ruotare il martello con
 *   cubic-bezier e lo ferma esattamente sul partecipante estratto.
 *
 * Nessuna immagine esterna: le locandine arrivano da /copertine, gli avatar
 * sono gli SVG inline già presenti nella pagina.
 */
(() => {
  'use strict';

  const dataNode = document.getElementById('social-data');
  let socialData = {};
  try {
    socialData = JSON.parse(dataNode ? dataNode.textContent : '{}') || {};
  } catch (_) {
    socialData = {};
  }
  const csrfToken = typeof socialData.csrfToken === 'string' ? socialData.csrfToken : '';
  const currentUserId = Number(socialData.currentUserId) || 0;

  const checkboxes = Array.from(document.querySelectorAll('.party-participant input[type="checkbox"]'));
  const meCheckbox = checkboxes.find((box) => box.closest('.party-participant--me'))
    || checkboxes.find((box) => Number(box.value) === currentUserId);

  const shuffleBtn = document.getElementById('shuffle-btn');
  const shuffleStatus = document.getElementById('shuffle-status');
  const shuffleSlot = document.getElementById('shuffle-slot');
  const shuffleResult = document.getElementById('shuffle-result');
  const candidatesList = document.getElementById('shuffle-candidates');

  const mjolnirBtn = document.getElementById('mjolnir-btn');
  const mjolnirArena = document.getElementById('mjolnir-arena');
  const mjolnirHammer = document.getElementById('mjolnir-hammer');
  const mjolnirPlayers = document.getElementById('mjolnir-players');
  const mjolnirHelp = document.getElementById('mjolnir-help');
  const mjolnirResult = document.getElementById('mjolnir-result');

  const reduceMotion = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  if (meCheckbox) {
    // L'utente corrente fa sempre parte della serata.
    meCheckbox.checked = true;
    meCheckbox.disabled = true;
  }

  /* Partecipanti -------------------------------------------------- */

  function participantFrom(box) {
    const label = box.closest('.party-participant');
    return {
      id: Number(box.value),
      name: box.dataset.name || 'Utente',
      avatar: label ? label.querySelector('.avatar') : null
    };
  }

  function selectedParticipants() {
    if (meCheckbox) meCheckbox.checked = true;
    const seen = new Set();
    return checkboxes
      .filter((box) => box.checked && Number(box.value))
      .map(participantFrom)
      .filter((person) => {
        if (seen.has(person.id)) return false;
        seen.add(person.id);
        return true;
      });
  }

  function setParticipantsLocked(locked) {
    for (const box of checkboxes) {
      if (box === meCheckbox) {
        box.disabled = true;
      } else {
        box.disabled = locked;
      }
    }
  }

  /* Party Shuffle ------------------------------------------------- */

  let candidates = [];
  let candidatesLoaded = false;
  let shuffleBusy = false;
  let fetchTimer = null;
  let fetchSequence = 0;

  function coverUrl(candidate) {
    return candidate && candidate.nome_file_copertina
      ? `/copertine/${encodeURIComponent(candidate.nome_file_copertina)}`
      : '';
  }

  function posterContent(candidate, placeholderClass) {
    if (candidate.copertina && candidate.nome_file_copertina) {
      const img = document.createElement('img');
      img.src = coverUrl(candidate);
      img.alt = `Copertina di ${candidate.titolo}`;
      img.loading = 'lazy';
      img.decoding = 'async';
      return img;
    }
    const span = document.createElement('span');
    if (placeholderClass) span.className = placeholderClass;
    span.textContent = candidate.titolo;
    return span;
  }

  function renderSlot(candidate, revealed) {
    if (!shuffleSlot) return;
    shuffleSlot.replaceChildren();
    if (!candidate) {
      const placeholder = document.createElement('span');
      placeholder.className = 'shuffle-placeholder';
      placeholder.textContent = 'Pronto a mescolare?';
      shuffleSlot.append(placeholder);
      shuffleSlot.removeAttribute('aria-label');
      return;
    }

    const poster = document.createElement('div');
    poster.className = 'shuffle-poster';
    if (candidate.copertina && candidate.nome_file_copertina) {
      poster.append(posterContent(candidate));
    } else {
      const text = document.createElement('div');
      text.className = 'shuffle-poster-text';
      const strong = document.createElement('strong');
      strong.textContent = candidate.titolo;
      const span = document.createElement('span');
      span.textContent = candidate.tipo === 'serie' ? 'Serie TV' : 'Film';
      text.append(strong, span);
      poster.append(text);
    }
    shuffleSlot.append(poster);
    if (revealed) {
      shuffleSlot.setAttribute('aria-label', `Film della Serata: ${candidate.titolo}`);
    } else {
      shuffleSlot.setAttribute('aria-label', 'Mescolamento dei titoli in corso');
    }
  }

  function renderCandidates() {
    if (!candidatesList) return;
    candidatesList.replaceChildren();
    if (!candidates.length) {
      const empty = document.createElement('li');
      empty.className = 'party-candidates-empty';
      empty.textContent = 'Nessun titolo disponibile per la selezione attuale.';
      candidatesList.append(empty);
      return;
    }
    for (const candidate of candidates) {
      const item = document.createElement('li');
      item.className = 'party-candidate';
      if (candidate.motivo) item.title = candidate.motivo;

      const poster = document.createElement('div');
      poster.className = 'party-candidate-poster';
      poster.append(posterContent(candidate));

      const title = document.createElement('span');
      title.className = 'party-candidate-title';
      title.textContent = candidate.titolo;

      const score = document.createElement('span');
      score.className = 'party-candidate-score';
      score.textContent = `Affinità ${candidate.score}%`;

      item.append(poster, title, score);
      candidatesList.append(item);
    }
  }

  function updateControls() {
    const participantCount = selectedParticipants().length;
    if (shuffleBtn) {
      shuffleBtn.disabled = shuffleBusy || !candidatesLoaded || candidates.length === 0;
      shuffleBtn.textContent = shuffleBusy ? 'Mescolo i titoli...' : 'Lancia Party Shuffle';
    }
    if (mjolnirBtn) {
      mjolnirBtn.disabled = mjolnirBusy || participantCount < 2;
      mjolnirBtn.textContent = mjolnirBusy ? 'Mjolnir in volo...' : 'Fai girare Mjolnir';
    }
  }

  async function fetchCandidates() {
    const sequence = ++fetchSequence;
    const participantIds = selectedParticipants().map((person) => person.id);

    candidates = [];
    candidatesLoaded = false;
    resetShuffleDisplay();
    renderCandidates();
    updateControls();
    if (shuffleStatus) shuffleStatus.textContent = 'Calcolo dei titoli compatibili...';

    try {
      const response = await fetch('/amici/party-shuffle', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new URLSearchParams({
          csrf_token: csrfToken,
          partecipanti: participantIds.join(',')
        })
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      if (sequence !== fetchSequence) return;

      candidates = Array.isArray(payload.candidati) ? payload.candidati : [];
      candidatesLoaded = true;
      renderCandidates();

      if (shuffleStatus) {
        if (!candidates.length) {
          shuffleStatus.textContent = payload.totale > 0
            ? 'I titoli compatibili sono già stati visti da qualcuno del gruppo. Prova a cambiare i partecipanti.'
            : 'Nessun titolo uscito resta da vedere per questo gruppo.';
        } else {
          const base = `${candidates.length} titoli compatibili su ${payload.totale} disponibili per il gruppo.`;
          shuffleStatus.textContent = payload.preferenze
            ? base
            : `${base} Nessun voto registrato: mescolanza libera.`;
        }
      }
    } catch (_) {
      if (sequence !== fetchSequence) return;
      candidates = [];
      candidatesLoaded = false;
      renderCandidates();
      if (shuffleStatus) {
        shuffleStatus.textContent = 'Non riesco a calcolare i titoli compatibili. Riprova tra poco.';
      }
    }
    updateControls();
  }

  function scheduleFetch() {
    window.clearTimeout(fetchTimer);
    fetchTimer = window.setTimeout(fetchCandidates, 240);
  }

  function resetShuffleDisplay() {
    if (shuffleResult) {
      shuffleResult.hidden = true;
      shuffleResult.replaceChildren();
    }
    if (shuffleSlot) {
      shuffleSlot.classList.remove('is-revealed', 'is-spinning');
      renderSlot(null, false);
    }
  }

  function weightedWinner() {
    const pool = candidates.slice(0, Math.min(16, candidates.length));
    const weights = pool.map((candidate) => Math.max(1, Number(candidate.score) || 0) + 6);
    const total = weights.reduce((sum, value) => sum + value, 0);
    let ticket = Math.random() * total;
    for (let index = 0; index < pool.length; index += 1) {
      ticket -= weights[index];
      if (ticket <= 0) return pool[index];
    }
    return pool[pool.length - 1];
  }

  function startShuffle() {
    if (shuffleBusy || !shuffleSlot || !candidates.length) return;

    shuffleBusy = true;
    setParticipantsLocked(true);
    updateControls();
    if (shuffleResult) shuffleResult.hidden = true;
    if (shuffleStatus) shuffleStatus.textContent = 'Sto mescolando i titoli del gruppo...';

    shuffleSlot.classList.remove('is-revealed');
    shuffleSlot.classList.add('is-spinning');

    const winner = weightedWinner();
    const pool = candidates.slice(0, Math.max(2, Math.min(14, candidates.length)));
    const duration = reduceMotion.matches ? 260 : 2100;
    const startedAt = performance.now();
    let currentIndex = Math.floor(Math.random() * pool.length);
    let lastIndex = -1;
    let nextChange = 0;

    function frame(now) {
      const progress = Math.min(1, (now - startedAt) / duration);
      if (now >= nextChange && progress < 0.97) {
        currentIndex = (currentIndex + 1 + Math.floor(Math.random() * Math.max(1, pool.length - 1))) % pool.length;
        if (currentIndex === lastIndex) currentIndex = (currentIndex + 1) % pool.length;
        lastIndex = currentIndex;
        renderSlot(pool[currentIndex], false);
        nextChange = now + 55 + 260 * Math.pow(progress, 2.4);
      }
      if (progress < 1) {
        window.requestAnimationFrame(frame);
      } else {
        revealWinner(winner);
      }
    }

    window.requestAnimationFrame(frame);
  }

  function revealWinner(candidate) {
    if (!shuffleSlot) return;
    renderSlot(candidate, true);
    shuffleSlot.classList.remove('is-spinning');
    shuffleSlot.classList.add('is-revealed');

    if (shuffleResult) {
      shuffleResult.replaceChildren();
      const title = document.createElement('strong');
      title.textContent = `Film della Serata: ${candidate.titolo}`;

      const meta = document.createElement('span');
      const parts = [];
      if (candidate.fase_nome) parts.push(candidate.fase_nome);
      if (candidate.anno_uscita) parts.push(String(candidate.anno_uscita));
      parts.push(`Affinità ${candidate.score}%`);
      meta.textContent = parts.join(' · ');

      shuffleResult.append(title, meta);
      if (candidate.motivo) {
        const reason = document.createElement('span');
        reason.textContent = candidate.motivo;
        shuffleResult.append(reason);
      }
      shuffleResult.hidden = false;
    }

    if (shuffleStatus) shuffleStatus.textContent = 'Il gruppo ha il suo film: buona serata MCU!';
    shuffleBusy = false;
    setParticipantsLocked(false);
    updateControls();
  }

  if (shuffleBtn) shuffleBtn.addEventListener('click', startShuffle);

  /* Mjolnir ------------------------------------------------------- */

  let mjolnirBusy = false;
  let hammerRotation = 0;

  function defaultMjolnirHelp() {
    if (!mjolnirHelp || mjolnirBusy) return;
    const count = selectedParticipants().length;
    if (count < 2) {
      mjolnirHelp.textContent = 'Seleziona almeno due partecipanti per far girare Mjolnir.';
    } else {
      mjolnirHelp.textContent = `${count} partecipanti nell'arena: Mjolnir sceglierà chi deciderà il film.`;
    }
  }

  function resetHammer() {
    hammerRotation = 0;
    if (mjolnirHammer) {
      mjolnirHammer.style.transition = 'none';
      mjolnirHammer.style.transform = 'translate(-100%, -50%) rotate(0deg)';
      // Forza il ricalcolo prima di riabilitare le transizioni.
      void mjolnirHammer.offsetWidth;
    }
    if (mjolnirArena) mjolnirArena.classList.remove('is-spinning');
    if (mjolnirResult) mjolnirResult.hidden = true;
  }

  function buildPlayers() {
    if (!mjolnirPlayers) return;
    const participants = selectedParticipants();
    const count = participants.length;
    mjolnirPlayers.replaceChildren();

    if (count >= 1) {
      // Raggio generoso per lasciare spazio ad avatar e nomi anche su mobile.
      const radius = count <= 2 ? 39 : 38.5;
      participants.forEach((person, index) => {
        const angle = -90 + (360 / count) * index;
        const radians = (angle * Math.PI) / 180;
        const player = document.createElement('div');
        player.className = 'mjolnir-player';
        player.dataset.angle = String(angle);
        player.dataset.id = String(person.id);
        player.style.left = `${(50 + Math.cos(radians) * radius).toFixed(3)}%`;
        player.style.top = `${(50 + Math.sin(radians) * radius).toFixed(3)}%`;

        if (person.avatar) player.insertAdjacentHTML('beforeend', person.avatar.outerHTML);

        const name = document.createElement('span');
        name.className = 'mjolnir-player-name';
        name.textContent = person.name;
        player.append(name);

        mjolnirPlayers.append(player);
      });
    }

    resetHammer();
    defaultMjolnirHelp();
    updateControls();
  }

  function finishMjolnir(winner) {
    if (!winner || !mjolnirArena) return;
    mjolnirArena.classList.remove('is-spinning');
    winner.classList.add('is-winner');

    const nameNode = winner.querySelector('.mjolnir-player-name');
    const name = nameNode ? nameNode.textContent : 'il prescelto';

    if (mjolnirResult) {
      mjolnirResult.replaceChildren();
      const avatar = winner.querySelector('.avatar');
      if (avatar) mjolnirResult.append(avatar.cloneNode(true));

      const text = document.createElement('div');
      text.className = 'mjolnir-result-text';
      const strong = document.createElement('strong');
      strong.textContent = `${name} è degno!`;
      const span = document.createElement('span');
      span.textContent = 'Sarà questa persona a scegliere il film della serata.';
      text.append(strong, span);
      mjolnirResult.append(text);
      mjolnirResult.hidden = false;
    }

    if (mjolnirHelp) mjolnirHelp.textContent = `Il martello ha scelto ${name}.`;
    mjolnirBusy = false;
    setParticipantsLocked(false);
    updateControls();
  }

  function spinMjolnir() {
    if (mjolnirBusy || !mjolnirHammer || !mjolnirPlayers || !mjolnirArena) return;
    const players = Array.from(mjolnirPlayers.querySelectorAll('.mjolnir-player'));
    if (players.length < 2) return;

    mjolnirBusy = true;
    setParticipantsLocked(true);
    updateControls();
    if (mjolnirResult) mjolnirResult.hidden = true;
    for (const player of players) player.classList.remove('is-winner');
    mjolnirArena.classList.add('is-spinning');
    if (mjolnirHelp) mjolnirHelp.textContent = 'Mjolnir sta valutando chi è degno...';

    const winner = players[Math.floor(Math.random() * players.length)];
    const angle = Number(winner.dataset.angle) || 0;
    // A rotazione 0 la testa del martello punta a sinistra (180°).
    const target = angle - 180;
    const normalized = ((hammerRotation % 360) + 360) % 360;
    const delta = ((target - normalized) % 360 + 360) % 360;
    const turns = 5 + Math.floor(Math.random() * 4);
    hammerRotation += delta + turns * 360;

    const duration = reduceMotion.matches ? 360 : 4200;
    mjolnirHammer.style.transition = `transform ${duration}ms cubic-bezier(0.12, 0.72, 0.08, 1)`;
    // Assicura che la transizione parta dal valore attuale (anche dopo un reset).
    void mjolnirHammer.offsetWidth;
    mjolnirHammer.style.transform = `translate(-100%, -50%) rotate(${hammerRotation}deg)`;

    let settled = false;
    const settle = () => {
      if (settled) return;
      settled = true;
      mjolnirHammer.removeEventListener('transitionend', onTransitionEnd);
      finishMjolnir(winner);
    };
    const onTransitionEnd = (event) => {
      if (event.target === mjolnirHammer && event.propertyName === 'transform') settle();
    };
    mjolnirHammer.addEventListener('transitionend', onTransitionEnd);
    window.setTimeout(settle, duration + 180);
  }

  if (mjolnirBtn) mjolnirBtn.addEventListener('click', spinMjolnir);

  /* Cambio partecipanti ------------------------------------------ */

  for (const box of checkboxes) {
    if (box === meCheckbox) continue;
    box.addEventListener('change', () => {
      if (mjolnirBusy || shuffleBusy) return;
      // La selezione è cambiata: i risultati precedenti non sono più validi.
      candidates = [];
      candidatesLoaded = false;
      resetShuffleDisplay();
      renderCandidates();
      updateControls();
      buildPlayers();
      scheduleFetch();
    });
  }

  // Avvio
  buildPlayers();
  renderCandidates();
  fetchCandidates();
})();
