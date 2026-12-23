import { MIGRATIONS } from './migrations/index.js';

// Splits a SQL script into single statements. Understands quoted strings
// and "--" comments, so a ";" inside product text can't break it.
export function splitSql(script) {
  const out = [];
  let cur = '';
  let inStr = false;
  for (let i = 0; i < script.length; i++) {
    const ch = script[i];
    if (inStr) {
      cur += ch;
      if (ch === "'") {
        if (script[i + 1] === "'") { cur += "'"; i++; } else inStr = false;
      }
    } else if (ch === "'") { inStr = true; cur += ch; }
    else if (ch === '-' && script[i + 1] === '-') {
      while (i < script.length && script[i] !== '\n') i++;
      cur += '\n';
    } else if (ch === ';') { if (cur.trim()) out.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

// Applies any migrations the database hasn't seen yet. Safe to call on every
// cold start: it is idempotent and costs one small query when up to date.
export async function migrate(db) {
  await db.run(`CREATE TABLE IF NOT EXISTS _migrations (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL DEFAULT (datetime('now')))`);
  const done = new Set((await db.all('SELECT id FROM _migrations')).map((r) => r.id));
  for (const m of MIGRATIONS) {
    if (done.has(m.id)) continue;
    const stmts = splitSql(m.sql).map((sql) => [sql, []]);
    stmts.push(['INSERT OR IGNORE INTO _migrations (id, name) VALUES (?, ?)', [m.id, m.name]]);
    try {
      await db.batch(stmts);
    } catch (e) {
      // Two cold starts can race on Cloudflare. The batch is all-or-nothing, so
      // if the other one already recorded this migration, there is nothing to do.
      if (!(await db.get('SELECT id FROM _migrations WHERE id = ?', m.id))) throw e;
    }
  }
}
