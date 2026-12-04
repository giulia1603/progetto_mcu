/**
 * Catalogo avatar Marvel disponibili. Le immagini reali vivono in
 * public/avatar/<file> e vengono servite da Express su /avatar/<file>.
 * La chiave salvata nel database resta quella storica (cap, panther, ...),
 * mentre `file` indica il nome effettivo dell'immagine su disco.
 */
const AVATARS = [
  { key: 'ironman', label: 'Iron Man', file: 'ironman_avatar.jpeg' },
  { key: 'cap', label: 'Captain America', file: 'captain_avatar.jpeg' },
  { key: 'thor', label: 'Thor', file: 'thor_avatar.jpeg' },
  { key: 'spiderman', label: 'Spider-Man', file: 'spiderman_avatar.jpeg' },
  { key: 'wanda', label: 'Scarlet Witch', file: 'wanda_avatar.jpeg' },
  { key: 'hulk', label: 'Hulk', file: 'hulk_avatar.jpeg' },
  { key: 'panther', label: 'Black Panther', file: 'blackpanther_avatar.jpeg' },
  { key: 'loki', label: 'Loki', file: 'loki_avatar.jpeg' },
  { key: 'starlord', label: 'Star-Lord', file: 'starlord_avatar.jpeg' },
  { key: 'groot', label: 'Groot', file: 'groot_avatar.png' },
  { key: 'blackwidow', label: 'Vedova Nera', file: 'blackwidow_avatar.jpeg' },
  { key: 'hawkeye', label: 'Occhio di Falco', file: 'hawkeye_avatar.jpeg' }
];

const DEFAULT_AVATAR = 'ironman';
const AVATAR_KEYS = new Set(AVATARS.map((avatar) => avatar.key));
const AVATAR_FILES = new Map(AVATARS.map((avatar) => [avatar.key, avatar.file]));

function isAvatarKey(value) {
  return typeof value === 'string' && AVATAR_KEYS.has(value);
}

function avatarFile(value) {
  return AVATAR_FILES.get(value) || AVATAR_FILES.get(DEFAULT_AVATAR);
}

module.exports = { AVATARS, DEFAULT_AVATAR, isAvatarKey, avatarFile };
