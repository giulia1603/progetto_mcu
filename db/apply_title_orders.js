const fs = require('fs');
const path = require('path');

const ORDER_DATA = path.join(__dirname, 'title_orders.json');

function normalizeTitle(title) {
  return String(title)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function resolveDocumentTitle(title, rowsByNormalizedTitle) {
  const normalized = normalizeTitle(title);
  if (rowsByNormalizedTitle.has(normalized)) return rowsByNormalizedTitle.get(normalized);

  // Nei documenti le prime stagioni sono indicate senza il numero di stagione.
  const aliases = {
    loki: 'loki stagione 1',
    whatif: 'what if stagione 1'
  };
  const alias = aliases[normalized];
  return alias ? rowsByNormalizedTitle.get(normalizeTitle(alias)) : undefined;
}

function applyTitleOrders(db) {
  if (!fs.existsSync(ORDER_DATA)) {
    throw new Error('File db/title_orders.json non trovato.');
  }

  const columns = new Set(db.prepare('PRAGMA table_info(film)').all().map((column) => column.name));
  if (!columns.has('ordine_uscita')) db.exec('ALTER TABLE film ADD COLUMN ordine_uscita INTEGER');
  if (!columns.has('ordine_cronologico')) db.exec('ALTER TABLE film ADD COLUMN ordine_cronologico INTEGER');

  const orders = JSON.parse(fs.readFileSync(ORDER_DATA, 'utf8'));
  const rowsByNormalizedTitle = new Map();
  for (const row of db.prepare('SELECT id, titolo FROM film ORDER BY id').all()) {
    const normalized = normalizeTitle(row.titolo);
    // In caso di dati preesistenti duplicati, si associa la prima riga e non se ne crea una nuova.
    if (!rowsByNormalizedTitle.has(normalized)) rowsByNormalizedTitle.set(normalized, row);
  }

  const update = db.prepare(`
    UPDATE film SET ordine_uscita = @release, ordine_cronologico = @chronological
    WHERE id = @id
  `);
  const updateOrders = db.transaction(() => {
    for (const [column, titles] of Object.entries({
      release: orders.uscita,
      chronological: orders.cronologico
    })) {
      titles.forEach((title, index) => {
        const row = resolveDocumentTitle(title, rowsByNormalizedTitle);
        if (!row) return; // Il documento può citare titoli non presenti nel catalogo corrente.
        const values = column === 'release'
          ? { id: row.id, release: index + 1, chronological: row.ordine_cronologico ?? null }
          : { id: row.id, release: row.ordine_uscita ?? null, chronological: index + 1 };
        update.run(values);
        row.ordine_uscita = values.release;
        row.ordine_cronologico = values.chronological;
      });
    }
  });
  updateOrders();
}

module.exports = applyTitleOrders;
