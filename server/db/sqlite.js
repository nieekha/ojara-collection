// SQLite-file adapter for a VPS or cPanel (Node.js 22.13+, built-in node:sqlite).
// Same interface as ./d1.js, so the rest of the app doesn't care where it runs.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const norm = (p) => p.map((v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v));

export function sqliteAdapter(file) {
  mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA synchronous = NORMAL;');
  const cache = new Map();
  const prep = (sql) => {
    let s = cache.get(sql);
    if (!s) { s = db.prepare(sql); if (cache.size < 500) cache.set(sql, s); }
    return s;
  };
  const plain = (row) => (row ? { ...row } : row);
  return {
    kind: 'sqlite',
    raw: db,
    async all(sql, ...params) { return prep(sql).all(...norm(params)).map(plain); },
    async get(sql, ...params) { return plain(prep(sql).get(...norm(params))) ?? null; },
    async run(sql, ...params) {
      const r = prep(sql).run(...norm(params));
      return { changes: Number(r.changes), lastId: Number(r.lastInsertRowid) };
    },
    async batch(stmts) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const out = stmts.map(([sql, params = []]) => {
          const s = prep(sql);
          return s.columns().length ? s.all(...norm(params)).map(plain) : (s.run(...norm(params)), []);
        });
        db.exec('COMMIT');
        return out;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
    close() { db.close(); },
  };
}
