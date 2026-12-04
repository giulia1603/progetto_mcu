/**
 * Catalogo avatar Marvel disponibili. I disegni SVG vivono nel partial
 * views/partials/avatar.ejs: nessun file immagine esterno.
 */
const AVATARS = [
  { key: 'ironman', label: 'Iron Man' },
  { key: 'cap', label: 'Captain America' },
  { key: 'thor', label: 'Thor' },
  { key: 'spiderman', label: 'Spider-Man' },
  { key: 'wanda', label: 'Scarlet Witch' },
  { key: 'hulk', label: 'Hulk' },
  { key: 'panther', label: 'Black Panther' },
  { key: 'loki', label: 'Loki' },
  { key: 'starlord', label: 'Star-Lord' },
  { key: 'groot', label: 'Groot' },
  { key: 'blackwidow', label: 'Vedova Nera' },
  { key: 'hawkeye', label: 'Occhio di Falco' }
];

const DEFAULT_AVATAR = 'ironman';
const AVATAR_KEYS = new Set(AVATARS.map((avatar) => avatar.key));

function isAvatarKey(value) {
  return typeof value === 'string' && AVATAR_KEYS.has(value);
}

module.exports = { AVATARS, DEFAULT_AVATAR, isAvatarKey };
