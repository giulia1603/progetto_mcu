/**
 * Schizzi colorati usati dal diario.
 * Ogni disegno è un piccolo SVG in stile bullet journal: contorni a penna
 * morbidi e irregolari, macchie di colore da pennarello e qualche segno
 * fuori posto per farlo sembrare disegnato a mano.
 */

const INK = '#3a2d26';

function svg(inner, rotation = 0) {
  return `<svg viewBox="0 0 120 120" role="img" aria-hidden="true" focusable="false" style="transform: rotate(${rotation}deg)"><g stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;
}

const DOODLES = {
  iron_man: svg(`
    <path d="M60 8c-16 0-27 9-29 25l-2 20c-1 13 3 27 11 38 6 8 13 13 20 16 7-3 14-8 20-16 8-11 12-25 11-38l-2-20C87 17 76 8 60 8z" fill="#cf2f2b"/>
    <path d="M33 30c-4 6-5 14-4 22l2 18 8-4-3-22z" fill="#a7232b"/>
    <path d="M87 30c4 6 5 14 4 22l-2 18-8-4 3-22z" fill="#a7232b"/>
    <circle cx="30" cy="54" r="4.2" fill="#f0b93b"/>
    <circle cx="90" cy="54" r="4.2" fill="#f0b93b"/>
    <path d="M44 28c5-4 11-6 16-6s11 2 16 6l3 22c1 12-3 24-10 33-3 4-6 7-9 9-3-2-6-5-9-9-7-9-11-21-10-33z" fill="#f0b93b"/>
    <path d="M46 45l13 4-1 8-14-4z" fill="#38bdf8" stroke="#1d6fa5" stroke-width="1.4"/>
    <path d="M74 45l-13 4 1 8 14-4z" fill="#38bdf8" stroke="#1d6fa5" stroke-width="1.4"/>
    <path d="M48 48l9 3M72 48l-9 3" stroke="#bdf2ff" stroke-width="2"/>
    <path d="M52 78h16" stroke="#7a3a12" stroke-width="3"/>
    <path d="M55 84h10" stroke="#7a3a12" stroke-width="2"/>
    <path d="M60 34v14" stroke="#b56d16" stroke-width="1.6" opacity=".6"/>
    <path d="M47 66l5 4M73 66l-5 4" stroke="#b56d16" stroke-width="1.6" opacity=".7"/>
    <path d="M40 24c4-6 11-10 20-10" stroke="#ffe1c4" stroke-width="3" opacity=".5"/>
    <path d="M28 70l-6 2M92 70l6 2" stroke="#f0b93b" stroke-width="2"/>
  `, -2),

  hulk: svg(`
    <path d="M44 78h14v20c0 5-3 8-7 8s-7-3-7-8z" fill="#5b9e48"/>
    <path d="M62 78h14v20c0 5-3 8-7 8s-7-3-7-8z" fill="#5b9e48"/>
    <path d="M36 42h21l1 30-4 7-4-4-4 3-4-4-3 4-3-9z" fill="#7a4fa0"/>
    <path d="M63 42h21l-1 30-3 9-3-4-4 4-4-3-4 4-4-7z" fill="#7a4fa0"/>
    <rect x="34" y="32" width="52" height="11" rx="4" fill="#5c3b8c"/>
    <rect x="53" y="33" width="14" height="9" rx="2" fill="#e0ae3f"/>
    <path d="M42 50l-2 25M74 50l2 25" stroke="#4a2a70" stroke-width="2" opacity=".8"/>
    <path d="M40 78l4-4 4 4 4-3 4 4M64 78l4-4 4 4 4-3 4 4" fill="none" stroke="#4a2a70" stroke-width="1.8" opacity=".75"/>
    <path d="M47 92h6M67 92h6" stroke="#2f5d2a" stroke-width="1.8" opacity=".7"/>
    <circle cx="21" cy="21" r="11" fill="#5b9e48" stroke="#2f5d2a" stroke-width="1.6"/>
    <path d="M21 21v-7a7 7 0 0 1 6 3.5zM21 21l6 3.5a7 7 0 0 1-6 3.5zM21 21l-6 3.5a7 7 0 0 1 0-7z" fill="#f4c542"/>
    <circle cx="21" cy="21" r="2" fill="#2f5d2a"/>
    <path d="M30 44l-5-4M27 56l-6-2" stroke="#f0b93b" stroke-width="2"/>
  `, 2),

  thor: svg(`
    <path d="M60 2l-8 13h6l-4 10 12-13h-6z" fill="#f4c542"/>
    <path d="M26 28h68l10 10v18l-10 10H26L16 56V38z" fill="#a7b0b8"/>
    <path d="M26 32h68l7 7H19z" fill="#cbd3d9"/>
    <path d="M19 55h82l-7 7H26z" fill="#77828b"/>
    <rect x="52" y="64" width="16" height="34" rx="6" fill="#8a5a34"/>
    <path d="M55 72l10-3M55 80l10-3M55 88l10-3" stroke="#5d3a1f" stroke-width="2"/>
    <path d="M52 98c5 3 11 3 16 0" stroke="#8a5a34" stroke-width="2.4"/>
    <circle cx="34" cy="44" r="2.4" fill="#77828b"/><circle cx="86" cy="44" r="2.4" fill="#77828b"/>
    <path d="M22 24l6 6M98 24l-6 6M18 80l8-4M102 80l-8-4" stroke="#f4c542" stroke-width="2.6"/>
  `, -3),

  cap: svg(`
    <circle cx="60" cy="60" r="39" fill="#cf2b2b"/>
    <circle cx="60" cy="60" r="30" fill="#f5efe2"/>
    <circle cx="60" cy="60" r="21" fill="#cf2b2b"/>
    <circle cx="60" cy="60" r="12" fill="#2f5aa8"/>
    <path d="M60 45l4.6 10 11 .8-8.6 7.4 2.7 10.8L60 68.7 50.3 74l2.7-10.8-8.6-7.4 11-.8z" fill="#f5efe2"/>
    <path d="M26 52c2-9 8-16 15-21" stroke="#ffe6d1" stroke-width="3" opacity=".5"/>
  `, 1),

  avengers: svg(`
    <circle cx="60" cy="60" r="40" fill="#2f5aa8"/>
    <circle cx="60" cy="60" r="36" fill="none" stroke="#cf2b2b" stroke-width="4"/>
    <path d="M35 92L57 27h6l22 65h-11L60 44 46 92z" fill="#f0b93b"/>
    <path d="M47 70h26" stroke="#f0b93b" stroke-width="8"/>
    <path d="M83 57l17 0-5-6M100 57l-5 6" stroke="#f0b93b" stroke-width="4"/>
    <path d="M28 38c4-6 9-10 15-13" stroke="#ffe6d1" stroke-width="3" opacity=".4"/>
  `, -1),

  guardians: svg(`
    <rect x="20" y="37" width="80" height="48" rx="7" fill="#e9a23c"/>
    <rect x="26" y="42" width="68" height="38" rx="4" fill="#f4e3c2"/>
    <rect x="28" y="47" width="64" height="17" rx="3" fill="#7a4fa0"/>
    <circle cx="44" cy="68" r="9" fill="#f5efe2"/>
    <circle cx="76" cy="68" r="9" fill="#f5efe2"/>
    <circle cx="44" cy="68" r="3.4" fill="#3a2d26"/>
    <circle cx="76" cy="68" r="3.4" fill="#3a2d26"/>
    <path d="M56 54h8M41 52l2 4M79 52l-2 4" stroke="#f4d27a" stroke-width="2"/>
    <path d="M22 44l6 6M22 78l6-6M98 44l-6 6M98 78l-6-6" stroke-width="1.8" opacity=".5"/>
  `, -2),

  ant_man: svg(`
    <path d="M36 48c0-15 10-25 24-25s24 10 24 25v14c0 14-9 24-24 24S36 76 36 62z" fill="#cf2f2b"/>
    <path d="M45 45c8-5 22-5 30 0v15c0 10-6 17-15 17s-15-7-15-17z" fill="#b9c0c7"/>
    <path d="M43 51c2-2 5-2 7 0M70 51c2-2 5-2 7 0"/>
    <path d="M50 54l6 2-1 4-6-2zM70 54l-6 2 1 4 6-2z" fill="#7fe3ff"/>
    <path d="M55 72h10M60 72v5"/>
    <path d="M42 27l-8-10M78 27l8-10" stroke-width="2.6"/>
    <path d="M36 82c5 5 10 8 16 9M84 82c-5 5-10 8-16 9" stroke="#f0b93b" stroke-width="2.4"/>
  `, 2),

  strange: svg(`
    <path d="M16 60c14-19 29-28 44-28s30 9 44 28c-14 19-29 28-44 28S30 79 16 60z" fill="#e0ae3f"/>
    <path d="M26 60c12-14 23-21 34-21s22 7 34 21c-12 14-23 21-34 21s-22-7-34-21z" fill="#4fa860"/>
    <circle cx="60" cy="60" r="13" fill="#2f6b3a"/>
    <circle cx="60" cy="60" r="6" fill="#bff0c0"/>
    <path d="M60 32v-8M60 88v8M16 60h-8M104 60h8M30 36l-6-6M90 36l6-6M30 84l-6 6M90 84l6 6" stroke="#f0b93b" stroke-width="2.4"/>
    <path d="M44 46c4-3 9-5 16-5" stroke="#fff3c9" stroke-width="2" opacity=".55"/>
  `, -1),

  spider: svg(`
    <path d="M60 2v30" stroke="#2a1a1a" stroke-width="1.6"/>
    <path d="M42 2h36M46 8h28M52 2l8 7 8-7" stroke="#2a1a1a" stroke-width="1.2" opacity=".5"/>
    <ellipse cx="60" cy="70" rx="12" ry="16" fill="#cf2f2b" stroke="#1d1d22" stroke-width="2.4"/>
    <ellipse cx="60" cy="50" rx="9" ry="8" fill="#1d1d22"/>
    <circle cx="60" cy="42" r="5" fill="#1d1d22"/>
    <circle cx="57.4" cy="41" r="1.3" fill="#f5efe2"/>
    <circle cx="62.6" cy="41" r="1.3" fill="#f5efe2"/>
    <g fill="none" stroke="#1d1d22" stroke-width="3" stroke-linecap="round">
      <path d="M53 48C42 42 36 34 27 34"/>
      <path d="M52 52C40 50 30 50 22 56"/>
      <path d="M52 55C40 58 33 66 26 72"/>
      <path d="M53 58C45 66 43 76 40 86"/>
      <path d="M67 48C78 42 84 34 93 34"/>
      <path d="M68 52C80 50 90 50 98 56"/>
      <path d="M68 55C80 58 87 66 94 72"/>
      <path d="M67 58C75 66 77 76 80 86"/>
    </g>
    <path d="M54 68c3-2 9-2 12 0" stroke="#7a1418" stroke-width="1.6" opacity=".7"/>
    <path d="M56 76c2 1 6 1 8 0" stroke="#7a1418" stroke-width="1.6" opacity=".6"/>
  `, 0),

  panther: svg(`
    <path d="M60 18l26 9v25c0 20-12 37-26 45-14-8-26-25-26-45V27z" fill="#1d1d22"/>
    <path d="M34 42l-8-11 14 3zM86 42l8-11-14 3z" fill="#1d1d22"/>
    <path d="M45 46c4-3 8-3 11 0M64 46c3-3 7-3 11 0" stroke="#c9c9d1" stroke-width="2.4"/>
    <path d="M52 64h16l-8 8z" fill="#7a4fa0"/>
    <path d="M51 82l9 7 9-7" stroke="#c9c9d1" stroke-width="1.8"/>
    <path d="M42 72l-7 4M78 72l7 4" stroke="#7a4fa0" stroke-width="2.6"/>
    <path d="M60 18v-8" stroke="#7a4fa0" stroke-width="2.4"/>
    <path d="M40 34c5-5 12-8 20-8" stroke="#8f8f9c" stroke-width="1.8" opacity=".6"/>
  `, 1),

  gauntlet: svg(`
    <path d="M30 52c0-8 6-14 14-14h32c8 0 14 6 14 14v28c0 9-6 15-14 15H44c-8 0-14-6-14-15z" fill="#e0ae3f"/>
    <path d="M28 39c0-5 4-9 9-9h10c5 0 9 4 9 9v9H28z" fill="#f4d27a"/>
    <path d="M60 30h9c5 0 9 4 9 9v9H60z" fill="#f4d27a"/>
    <path d="M30 78h60v7c0 7-5 12-12 12H42c-7 0-12-5-12-12z" fill="#5c3b8c"/>
    <circle cx="44" cy="55" r="4.4" fill="#8e4fc4"/><circle cx="60" cy="52" r="4.4" fill="#3f78d0"/><circle cx="76" cy="55" r="4.4" fill="#cf2b2b"/>
    <circle cx="50" cy="70" r="4.4" fill="#e07b2c"/><circle cx="70" cy="70" r="4.4" fill="#4fa860"/><circle cx="60" cy="82" r="4" fill="#f4c542"/>
    <path d="M34 44c1-3 4-5 7-5M82 44c-1-3-4-5-7-5" stroke="#fff3c9" stroke-width="2" opacity=".7"/>
    <path d="M24 56l-8 3M96 56l8 3M26 76l-7 5M94 76l7 5" stroke="#8e4fc4" stroke-width="2.2"/>
  `, 2),

  captain_marvel: svg(`
    <path d="M26 40l18 8-8 14 16 8-10 12 16 8-14 10-20-14 6-12-12-10 12-10z" fill="#cf2b2b" opacity=".9"/>
    <path d="M60 20l8 16 18-4-8 16 14 12-18 4 0 18-14-12-14 12 0-18-18-4 14-12-8-16 18 4z" fill="#f0b93b"/>
    <path d="M60 36l4.4 9 10 .8-7.5 6.6 2.3 9.8L60 56.6 50.8 62l2.3-9.8-7.5-6.6 10-.8z" fill="#2f5aa8"/>
    <path d="M60 20l-2 16M60 20l2 16" stroke="#fff3c9" stroke-width="1.6" opacity=".6"/>
    <path d="M26 78l10-4M94 78l-10-4" stroke="#e0559a" stroke-width="2.4"/>
  `, 3),

  wanda: svg(`
    <path d="M14 44l44-14 2 58-44 14z" fill="#7a0b10"/>
    <path d="M106 44l-44-14-2 58 44 14z" fill="#7a0b10"/>
    <path d="M14 44l44-14 2 7-44 14z" fill="#c9a24a"/>
    <path d="M106 44l-44-14-2 7 44 14z" fill="#c9a24a"/>
    <path d="M18 47l40-12 2 50-40 12z" fill="#f4e3c2"/>
    <path d="M102 47l-40-12-2 50 40 12z" fill="#f4e3c2"/>
    <path d="M58 33l4 0 2 54-4 0z" fill="#3d0508"/>
    <path d="M22 52l36-11M22 64l36-11M22 76l36-11M22 88l36-11" stroke="#c9a24a" stroke-width="1" opacity=".45"/>
    <path d="M98 52l-36-11M98 64l-36-11M98 76l-36-11M98 88l-36-11" stroke="#c9a24a" stroke-width="1" opacity=".45"/>
    <path d="M18 94l40-12 2 8-40 12zM102 94l-40-12-2 8 40 12z" fill="#3d0508"/>
    <circle cx="17" cy="97" r="3" fill="#c9a24a"/>
    <circle cx="103" cy="97" r="3" fill="#c9a24a"/>
    <path d="M24 24l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#ed1d24"/>
    <path d="M96 20l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ed1d24"/>
    <circle cx="36" cy="14" r="2" fill="#ed1d24"/>
    <circle cx="84" cy="12" r="2" fill="#ed1d24"/>
    <path d="M30 108l4-6 4 6M86 108l4-6 4 6" stroke="#ed1d24" stroke-width="2"/>
    <path d="M20 30c-6 4-8 10-4 14M100 30c6 4 8 10 4 14" fill="none" stroke="#ed1d24" stroke-width="2" opacity=".7"/>
  `, -2),

  falcon: svg(`
    <path d="M60 44C48 30 30 24 14 26c4 16 16 28 36 33M60 44c12-14 30-20 46-18-4 16-16 28-36 33" fill="#cf2b2b"/>
    <path d="M24 32c10 4 20 9 28 15M96 32c-10 4-20 9-28 15" stroke="#8f1a1f" stroke-width="2" opacity=".6"/>
    <path d="M60 42v40" stroke-width="3"/>
    <path d="M52 86c3 5 6 5 8 0 2 5 5 5 8 0" stroke="#b9c0c7" stroke-width="3"/>
    <path d="M55 52l-6 7M65 52l6 7" stroke="#f0b93b" stroke-width="2.2"/>
    <path d="M20 20l6 8M100 20l-6 8" stroke="#7fd0ff" stroke-width="2"/>
  `, 2),

  loki: svg(`
    <path d="M42 54c0-14 8-23 18-23s18 9 18 23v10c0 13-8 21-18 21s-18-8-18-21z" fill="#e0ae3f"/>
    <path d="M43 48C31 38 26 22 31 13c10 4 17 16 17 28M77 48c12-10 17-26 12-35-10 4-17 16-17 28" fill="#f4d27a"/>
    <path d="M50 60c4-3 16-3 20 0M55 50c2-2 8-2 10 0"/>
    <circle cx="60" cy="67" r="4" fill="#4fa860"/>
    <path d="M38 88c10 6 34 6 44 0" stroke="#4fa860" stroke-width="3"/>
    <path d="M45 34c4-3 8-3 11 0M67 33c3-2 6-2 9 0" stroke="#fff3c9" stroke-width="1.6" opacity=".6"/>
  `, 0),

  widow: svg(`
    <circle cx="60" cy="58" r="34" fill="#1d1d22"/>
    <path d="M45 31h30l-6 27 6 27H45l6-27z" fill="#cf2b2b"/>
    <path d="M30 58h10M80 58h10M36 30l6 7M84 30l-6 7M36 86l6-7M84 86l-6-7" stroke="#7fd0ff" stroke-width="2.4"/>
    <path d="M42 34c5-4 11-7 18-7" stroke="#8f8f9c" stroke-width="1.8" opacity=".6"/>
    <path d="M24 46c-4 6-4 18 0 24M96 46c4 6 4 18 0 24" stroke-width="1.6" opacity=".5"/>
  `, 1),

  watcher: svg(`
    <path d="M16 60c14-20 30-30 44-30s30 10 44 30c-14 20-30 30-44 30S30 80 16 60z" fill="#2f5aa8"/>
    <path d="M24 58c12-15 24-23 36-23s24 8 36 23c-12 15-24 23-36 23s-24-8-36-23z" fill="#f5efe2"/>
    <circle cx="60" cy="58" r="15" fill="#e0ae3f"/>
    <circle cx="60" cy="58" r="7" fill="#1d1d22"/>
    <circle cx="56" cy="53" r="2.4" fill="#f5efe2"/>
    <path d="M22 34l5 7M98 34l-5 7M22 84l5-7M98 84l-5-7" stroke="#7fd0ff" stroke-width="2.2"/>
    <circle cx="30" cy="30" r="2" fill="#f4c542"/><circle cx="95" cy="26" r="2" fill="#f4c542"/>
  `, -2),

  rings: svg(`
    <circle cx="60" cy="54" r="27" fill="none" stroke="#e0ae3f" stroke-width="7"/>
    <circle cx="60" cy="54" r="27" fill="none" stroke="#a7232b" stroke-width="2.4"/>
    <circle cx="28" cy="42" r="10" fill="none" stroke="#e0ae3f" stroke-width="4"/>
    <circle cx="92" cy="42" r="10" fill="none" stroke="#e0ae3f" stroke-width="4"/>
    <circle cx="30" cy="76" r="8" fill="none" stroke="#f4d27a" stroke-width="3.4"/>
    <circle cx="90" cy="76" r="8" fill="none" stroke="#f4d27a" stroke-width="3.4"/>
    <path d="M60 27v-8M60 81v8M46 34l-5-6M74 34l5-6" stroke="#f4c542" stroke-width="2.4"/>
    <path d="M45 54c8-5 22-5 30 0" stroke="#fff3c9" stroke-width="2" opacity=".55"/>
  `, -3),

  celestial: svg(`
    <path d="M60 22c8 0 14 6 14 14v10l10 12-8 14H44l-8-14 10-12V36c0-8 6-14 14-14z" fill="#2f5aa8"/>
    <path d="M50 50l10-6 10 6-4 10H54z" fill="#cf2b2b"/>
    <circle cx="60" cy="42" r="5" fill="#f4c542"/>
    <path d="M60 22V10M60 98v-8M24 60h-9M105 60h-9M33 32l-6-6M87 32l6-6M33 86l-6 6M87 86l6 6" stroke="#f0b93b" stroke-width="2.4"/>
    <path d="M38 72l-6 8M82 72l6 8" stroke="#7fd0ff" stroke-width="2"/>
    <circle cx="30" cy="20" r="2" fill="#7fd0ff"/><circle cx="94" cy="76" r="2" fill="#7fd0ff"/>
  `, 2),

  bow: svg(`
    <circle cx="60" cy="58" r="30" fill="none" stroke="#cf2b2b" stroke-width="5"/>
    <circle cx="60" cy="58" r="20" fill="none" stroke="#f5efe2" stroke-width="4"/>
    <circle cx="60" cy="58" r="9" fill="#cf2b2b"/>
    <path d="M30 20c22 10 22 66 0 76" fill="none" stroke="#7a4fa0" stroke-width="4"/>
    <path d="M30 20l-6 16M30 96l-6-16M30 20l66 38-66 38" stroke="#3a2d26" stroke-width="1.8"/>
    <path d="M90 58h16M99 52l7 6-7 6" stroke="#f0b93b" stroke-width="3"/>
    <path d="M32 34l5 6M32 82l5-6" stroke="#f4d27a" stroke-width="1.8"/>
  `, -1),

  moon: svg(`
    <path d="M70 18c-20 2-34 20-30 40 3 17 17 29 34 29-13-8-19-24-14-38 4-11 12-20 10-31z" fill="#f4c542"/>
    <path d="M70 18c-4 12-12 21-10 33 1 6 4 12 8 17-2-13 4-25 12-33 4-5 8-9 9-14-6-2-12-3-19-3z" fill="#e0ae3f" opacity=".7"/>
    <path d="M26 28l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM91 72l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#f5efe2"/>
    <circle cx="86" cy="30" r="2" fill="#7fd0ff"/><circle cx="34" cy="84" r="2" fill="#7fd0ff"/>
    <path d="M22 64c3 1 6 1 9 0" stroke="#7a4fa0" stroke-width="2"/>
  `, 2),

  lightning: svg(`
    <path d="M66 12L34 62h20l-8 46 36-58H60z" fill="#f4c542"/>
    <path d="M66 12L50 40l6-4-4 26 14-24-2 4z" fill="#fff3c9" opacity=".6"/>
    <path d="M24 34l8 4M96 34l-8 4M24 84l8-4M96 84l-8-4" stroke="#e0559a" stroke-width="2.4"/>
    <circle cx="30" cy="58" r="3" fill="#2f8fd0"/><circle cx="92" cy="58" r="3" fill="#2f8fd0"/>
    <path d="M42 22l6 2M74 92l6-2" stroke="#2f8fd0" stroke-width="2"/>
  `, -2),

  scales: svg(`
    <path d="M60 18v54M36 22h48" stroke="#e0ae3f" stroke-width="3.4"/>
    <circle cx="60" cy="78" r="5" fill="#e0ae3f"/>
    <path d="M26 28l-10 18h20zM86 28l-10 18h20z" fill="#f4d27a"/>
    <path d="M16 46c2 7 7 10 10 10s8-3 10-10M76 46c2 7 7 10 10 10s8-3 10-10" fill="none" stroke-width="2"/>
    <path d="M40 92c8 6 32 6 40 0" stroke="#5b9e48" stroke-width="4"/>
    <path d="M48 88c0-6 4-10 10-10s10 4 10 10" fill="#5b9e48"/>
    <path d="M28 74l-6 6M92 74l6 6" stroke="#e0559a" stroke-width="2"/>
  `, 1),

  skrull: svg(`
    <path d="M36 46c0-15 10-26 24-26s24 11 24 26v16c0 19-11 33-24 39-13-6-24-20-24-39z" fill="#5b9e48"/>
    <path d="M32 38l-10-6 4 14M88 38l10-6-4 14" fill="#5b9e48"/>
    <path d="M46 50c3-2 6-2 9 0M65 50c3-2 6-2 9 0" stroke="#f4c542" stroke-width="3"/>
    <path d="M52 70h16M50 82c4-3 7-3 10 0M60 82c3-3 6-3 10 0" stroke="#5c3b8c" stroke-width="2.6"/>
    <path d="M44 34c4-3 8-4 12-4" stroke="#a8d48f" stroke-width="1.8" opacity=".7"/>
  `, -1),

  echo: svg(`
    <path d="M52 94V58c0-5 7-5 7 0V40c0-5 7-5 7 0v18-24c0-5 7-5 7 0v24-12c0-5 7-5 7 0v12-6c0-5 7-5 7 0v26c0 14-8 24-21 24s-14-8-14-8z" fill="#c77b4a"/>
    <path d="M52 66c-8-4-15 3-11 10 3 6 8 9 14 9" fill="#a95f3c"/>
    <path d="M30 42c-7 10-7 26 0 36M20 32c-11 16-11 40 0 56" stroke="#cf2b2b" stroke-width="2.4"/>
    <path d="M84 46c5 8 5 20 0 28M94 38c8 12 8 30 0 42" stroke="#e0ae3f" stroke-width="2.2"/>
    <path d="M62 86c4 1 7 1 10 0" stroke="#f4d27a" stroke-width="1.8"/>
  `, 2),

  agatha: svg(`
    <path d="M36 82c12 6 36 6 48 0l-8-6 8-34c-8 5-12 6-16-4-4 6-12 9-20 7l-4 31z" fill="#5c3b8c"/>
    <path d="M28 82c14 8 50 8 64 0" stroke="#7a4fa0" stroke-width="5"/>
    <path d="M44 46l16-6 16 6" stroke="#e0ae3f" stroke-width="4"/>
    <circle cx="60" cy="88" r="3" fill="#e0ae3f"/>
    <path d="M24 34l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM94 58l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#e0559a"/>
    <path d="M30 62c6-4 10 4 16 0" stroke="#c94bb0" stroke-width="2"/>
  `, -2),

  thunderbolt: svg(`
    <circle cx="60" cy="60" r="38" fill="#cf2b2b"/>
    <path d="M68 20L38 66h18l-8 40 36-52H62z" fill="#f4c542"/>
    <path d="M68 20L52 48l6-2-4 22 12-20-2 4z" fill="#fff3c9" opacity=".6"/>
    <path d="M26 30l8 4M94 30l-8 4M26 90l8-4M94 90l-8-4" stroke="#f5efe2" stroke-width="2.4"/>
    <path d="M42 60h-8M86 60h-8" stroke="#2a1a1a" stroke-width="2"/>
  `, 3),

  ironheart: svg(`
    <path d="M60 96S28 77 28 53c0-12 8-21 19-21 7 0 11 4 13 10 2-6 6-10 13-10 11 0 19 9 19 21 0 24-32 43-32 43z" fill="#cf2b2b"/>
    <path d="M60 84S38 70 38 54c0-8 5-14 12-14 4 0 7 3 8 7 1-4 4-7 8-7 7 0 12 6 12 14 0 16-18 30-18 30z" fill="#f0b93b"/>
    <path d="M60 72c-7-6-12-11-12-17 0-4 2-7 6-7 3 0 5 2 6 5 1-3 3-5 6-5 4 0 6 3 6 7 0 6-5 11-12 17z" fill="#ff7eb6"/>
    <path d="M60 62v8M56 66h8" stroke="#fff3c9" stroke-width="2"/>
    <path d="M34 40l-7-4M86 40l7-4M30 58l-8-2M90 58l8-2" stroke="#ff9ccf" stroke-width="2"/>
  `, -1),

  deadpool: svg(`
    <path d="M34 48c0-17 11-28 26-28s26 11 26 28v14c0 18-11 32-26 38-15-6-26-20-26-38z" fill="#cf2f2b"/>
    <path d="M38 49c4-7 11-10 18-8-2 8-9 14-18 14z" fill="#1d1d22"/>
    <path d="M82 49c-4-7-11-10-18-8 2 8 9 14 18 14z" fill="#1d1d22"/>
    <path d="M45 48c2-3 5-4 8-3-1 4-4 6-8 6zM75 48c-2-3-5-4-8-3 1 4 4 6 8 6z" fill="#f5efe2"/>
    <path d="M34 42c8 2 14 3 20 3M86 42c-8 2-14 3-20 3" stroke="#5b3a24" stroke-width="2.4"/>
    <path d="M52 78c5-3 11-3 16 0" stroke-width="2.2"/>
    <path d="M40 34l-6-6M80 34l6-6" stroke="#f0b93b" stroke-width="2"/>
  `, 2),

  fantastic_four: svg(`
    <circle cx="60" cy="60" r="40" fill="#f5efe2"/>
    <circle cx="60" cy="60" r="40" fill="none" stroke="#cf2b2b" stroke-width="5"/>
    <path d="M82 24v72M82 24L46 64h36" fill="none" stroke="#2f5aa8" stroke-width="9"/>
    <path d="M82 24v72M82 24L46 64h36" fill="none" stroke="#7fd0ff" stroke-width="3" opacity=".6"/>
    <path d="M24 32c8 3 14 8 18 14M24 88c8-3 14-8 18-14M96 32c-8 3-14 8-18 14M96 88c-8-3-14-8-18-14" stroke="#f0b93b" stroke-width="2"/>
    <circle cx="30" cy="24" r="2" fill="#f4c542"/><circle cx="94" cy="20" r="2" fill="#f4c542"/>
  `, 0),

  zombie: svg(`
    <path d="M70 96l16 10-15 12-18-5z" fill="#5c3b8c"/>
    <path d="M48 94V60c0-5 8-5 8 0V44c0-5 8-5 8 0v16-22c0-5 8-5 8 0v22-12c0-5 8-5 8 0v12-6c0-5 8-5 8 0v26c0 15-9 25-22 25S48 88 48 74z" fill="#6f9b52"/>
    <path d="M49 62c-7-3-14 2-11 9 3 7 9 10 15 9" fill="#587d42"/>
    <path d="M55 54l-2 9M66 38l-2 10M77 44l-2 10" stroke="#cf2b2b" stroke-width="2.2"/>
    <path d="M55 84c7 3 16 3 22 0" stroke="#3f5c2f" stroke-width="2"/>
    <path d="M62 60l-1 6M72 66l-1 6" stroke="#3f5c2f" stroke-width="1.6"/>
    <circle cx="94" cy="42" r="2.4" fill="#1d1d22"/>
  `, -3),

  clapper: svg(`
    <rect x="20" y="46" width="80" height="44" rx="5" fill="#1d1d22"/>
    <path d="M20 60h80" stroke="#f5efe2" stroke-width="3"/>
    <path d="M28 46l8-14M46 46l8-14M64 46l8-14M82 46l8-14" stroke="#f5efe2" stroke-width="5"/>
    <path d="M28 72h22M60 72h22" stroke="#f5efe2" stroke-width="2.6"/>
    <path d="M60 66l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-1z" fill="#f0b93b"/>
    <path d="M20 76h80l-3 14H23z" fill="#cf2b2b" opacity=".9"/>
    <path d="M20 46l8-14h80l-8 14z" fill="#f5efe2"/>
  `, -2),

  vision: svg(`
    <path d="M36 46c0-15 10-25 24-25s24 10 24 25v14c0 19-11 33-24 39-13-6-24-20-24-39z" fill="#a7232b"/>
    <path d="M42 52c4 8 10 13 18 15 8-2 14-7 18-15" fill="#7c1418" opacity=".8"/>
    <path d="M48 52l8 4M64 56l8-4" stroke="#c9f2d8" stroke-width="3"/>
    <path d="M56 74h8" stroke-width="2.2"/>
    <path d="M60 21V10M52 10h16" stroke="#e0ae3f" stroke-width="3"/>
    <circle cx="60" cy="10" r="4" fill="#f4c542"/>
    <path d="M34 74l-8 6M86 74l8 6" stroke="#4fa860" stroke-width="2"/>
  `, -1),

  doom: svg(`
    <path d="M34 44c0-16 11-26 26-26s26 10 26 26v18c0 20-11 34-26 40-15-6-26-20-26-40z" fill="#4f7a3a"/>
    <path d="M42 44c0-12 8-20 18-20s18 8 18 20v18c0 14-7 25-18 31-11-6-18-17-18-31z" fill="#b9c0c7"/>
    <path d="M45 48c3-3 7-4 11-3v8H45zM75 48c-3-3-7-4-11-3v8h11z" fill="#1d1d22"/>
    <path d="M52 64h16l-8 10z" fill="#1d1d22"/>
    <path d="M48 84h24M48 84v6M72 84v6" stroke="#77828b" stroke-width="2"/>
    <path d="M34 34l-7-7M86 34l7-7M34 84l-8 6M86 84l8 6" stroke="#5c3b8c" stroke-width="2.4"/>
  `, 1),

  daredevil: svg(`
    <path d="M36 28v64h9c17 0 27-12 27-32S62 28 45 28z" fill="#a7232b"/>
    <path d="M68 28v64h9c17 0 27-12 27-32S94 28 77 28z" fill="#a7232b"/>
    <path d="M45 40h8M77 40h8" stroke="#1d1d22" stroke-width="2.6"/>
    <path d="M36 28c8-4 16-6 24-6M68 28c8-4 16-6 24-6" stroke="#e06a5e" stroke-width="2" opacity=".7"/>
    <path d="M32 20l-5-6M96 20l5-6" stroke="#cf2b2b" stroke-width="2"/>
  `, 1)
};

function normalizeTitle(title) {
  return String(title || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

const TITLE_TO_DOODLE = {
  'Iron Man': 'iron_man',
  "L'incredibile Hulk": 'hulk',
  'Iron Man 2': 'iron_man',
  'Iron Man 3': 'iron_man',
  'Thor': 'thor',
  'Thor: The Dark World': 'thor',
  'Thor: Ragnarok': 'thor',
  'Thor: Love and Thunder': 'thor',
  'Captain America: Il primo Vendicatore': 'cap',
  'Captain America: The Winter Soldier': 'cap',
  'Captain America: Civil War': 'cap',
  'Captain America: Brave New World': 'cap',
  'The Avengers': 'avengers',
  'Avengers: Age of Ultron': 'avengers',
  'Avengers: Infinity War': 'gauntlet',
  'Avengers: Endgame': 'gauntlet',
  'Avengers: Doomsday': 'doom',
  'Avengers: Secret Wars': 'gauntlet',
  'Guardiani della Galassia': 'guardians',
  'Guardiani della Galassia Vol. 2': 'guardians',
  'Guardiani della Galassia Vol. 3': 'guardians',
  'Ant-Man': 'ant_man',
  'Ant-Man and the Wasp': 'ant_man',
  'Ant-Man and the Wasp: Quantumania': 'ant_man',
  'Doctor Strange': 'strange',
  'Doctor Strange nel Multiverso della Follia': 'strange',
  'Spider-Man: Homecoming': 'spider',
  'Spider-Man: Far From Home': 'spider',
  'Spider-Man: No Way Home': 'spider',
  'Spider-Man: Brand New Day': 'spider',
  'Il vostro amichevole Spider-Man di quartiere (Stagione 1)': 'spider',
  'Black Panther': 'panther',
  'Black Panther: Wakanda Forever': 'panther',
  'Eyes of Wakanda': 'panther',
  'Captain Marvel': 'captain_marvel',
  'The Marvels': 'captain_marvel',
  'WandaVision': 'wanda',
  'The Falcon and the Winter Soldier': 'falcon',
  'Loki (Stagione 1)': 'loki',
  'Loki (Stagione 2)': 'loki',
  'What If...? (Stagione 1)': 'watcher',
  'What If...? (Stagione 2)': 'watcher',
  'What If...? (Stagione 3)': 'watcher',
  'Black Widow': 'widow',
  'Shang-Chi e la leggenda dei Dieci Anelli': 'rings',
  'Eternals': 'celestial',
  'Hawkeye': 'bow',
  'Moon Knight': 'moon',
  'Ms. Marvel': 'lightning',
  'She-Hulk: Attorney at Law': 'scales',
  'Secret Invasion': 'skrull',
  'Echo': 'echo',
  'Agatha All Along': 'agatha',
  'Daredevil: Born Again (Stagione 1)': 'daredevil',
  'Thunderbolts': 'thunderbolt',
  'Ironheart': 'ironheart',
  'Deadpool & Wolverine': 'deadpool',
  'I Fantastici Quattro: Gli Inizi': 'fantastic_four',
  'Marvel Zombies': 'zombie',
  'Wonder Man': 'clapper',
  'VisionQuest': 'vision'
};

const NORMALIZED_TITLE_TO_DOODLE = Object.fromEntries(
  Object.entries(TITLE_TO_DOODLE).map(([title, key]) => [normalizeTitle(title), key])
);

function doodleKeyForTitle(title) {
  return NORMALIZED_TITLE_TO_DOODLE[normalizeTitle(title)] || 'clapper';
}

function doodleForTitle(title) {
  return DOODLES[doodleKeyForTitle(title)] || DOODLES.clapper;
}

module.exports = {
  DOODLES,
  doodleKeyForTitle,
  doodleForTitle
};
