// Cloudflare D1 adapter. Same interface as ./sqlite.js.
const norm = (p) => p.map((v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v));

export function d1Adapter(d1) {
  const prep = (sql, params) => d1.prepare(sql).bind(...norm(params));
  return {
    kind: 'd1',
    async all(sql, ...params) { return (await prep(sql, params).all()).results; },
    async get(sql, ...params) { return (await prep(sql, params).first()) ?? null; },
    async run(sql, ...params) {
      const r = await prep(sql, params).run();
      return { changes: r.meta.changes, lastId: r.meta.last_row_id };
    },
    // Runs every statement in one transaction (all or nothing).
    async batch(stmts) {
      const res = await d1.batch(stmts.map(([sql, params = []]) => prep(sql, params)));
      return res.map((r) => r.results ?? []);
    },
  };
}
