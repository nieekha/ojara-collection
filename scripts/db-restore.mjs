// Restores a backup made from Admin → Settings & security → Download backup
// into the SQLite file used on a VPS / cPanel.
//   npm run db:restore -- path/to/ojara-backup.sql
// Start the app once first so the tables exist. On Cloudflare instead run:
//   npx wrangler d1 execute ojara-collection-db --remote --file path/to/ojara-backup.sql
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sqliteAdapter } from '../server/db/sqlite.js';
import { migrate, splitSql } from '../server/db/migrate.js';

const file = process.argv[2];
if (!file) { console.error('Usage: npm run db:restore -- <backup.sql>'); process.exit(1); }
const db = sqliteAdapter(join(process.env.DATA_DIR || 'data', 'ojara.db'));
await migrate(db);
const stmts = splitSql(readFileSync(file, 'utf8')).filter((s) => !/^PRAGMA/i.test(s));
db.raw.exec('PRAGMA foreign_keys = OFF');
await db.batch(stmts.map((s) => [s, []]));
db.raw.exec('PRAGMA foreign_keys = ON');
console.log(`Restored ${stmts.length} statements into ${join(process.env.DATA_DIR || 'data', 'ojara.db')}`);
db.close();
