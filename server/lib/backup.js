// Full database backup as a plain .sql file. It restores onto any copy of this
// app (D1 or a SQLite file) after the schema exists, which the app creates by
// itself on first start. See BACKEND.md → "Moving hosts".
const TABLES = ['settings', 'collections', 'products', 'home_items', 'orders', 'order_items',
  'order_events', 'messages', 'admins', 'audit_log'];

const lit = (v) => (v === null || v === undefined ? 'NULL'
  : typeof v === 'number' || typeof v === 'bigint' ? String(v)
  : `'${String(v).replace(/'/g, "''")}'`);

export async function exportSql(db) {
  const lines = [
    `-- Ojara Collection database backup, ${new Date().toISOString()}`,
    '-- Restore: load into a database where the app has already started once.',
    'PRAGMA defer_foreign_keys = ON;',
  ];
  for (const t of [...TABLES].reverse()) lines.push(`DELETE FROM ${t};`);
  for (const t of TABLES) {
    const rows = await db.all(`SELECT * FROM ${t}`);
    for (const r of rows) {
      const cols = Object.keys(r);
      lines.push(`INSERT INTO ${t} (${cols.join(', ')}) VALUES (${cols.map((c) => lit(r[c])).join(', ')});`);
    }
  }
  return lines.join('\n') + '\n';
}
