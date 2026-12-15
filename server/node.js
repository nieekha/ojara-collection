// Node.js entry for a VPS or cPanel ("Setup Node.js App"). Serves the API,
// uploaded images and the built site from one process.
//
//   npm run build && npm start
//
// Settings come from environment variables (or a .env file next to package.json):
//   PORT                    default 8787
//   DATA_DIR                where the database and uploads live, default ./data
//   ADMIN_SETUP_TOKEN_HASH  SHA-256 of the one-time setup token (see BACKEND.md)
//   TRUST_PROXY=1           set when behind nginx/Apache/cPanel so client IPs and https are read correctly
//   PUBLIC_ORIGIN           e.g. https://ojaracollection.com
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { sqliteAdapter } from './db/sqlite.js';
import { diskStorage } from './storage/disk.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
if (existsSync(join(root, '.env'))) process.loadEnvFile(join(root, '.env'));
// Fall back to the hash committed in wrangler.jsonc so both hosts share one setup token.
if (!process.env.ADMIN_SETUP_TOKEN_HASH) {
  try {
    const m = readFileSync(join(root, 'wrangler.jsonc'), 'utf8').match(/"ADMIN_SETUP_TOKEN_HASH":\s*"([0-9a-f]{64})"/);
    if (m) process.env.ADMIN_SETUP_TOKEN_HASH = m[1];
  } catch { /* no wrangler config */ }
}

const env = process.env;
const dataDir = env.DATA_DIR || join(root, 'data');
const trustProxy = env.TRUST_PROXY === '1';
const db = sqliteAdapter(join(dataDir, 'ojara.db'));
const storage = diskStorage(join(dataDir, 'media'));
const dist = join(root, 'dist');

const app = createApp((c) => {
  const fwd = (h) => (trustProxy ? c.req.header(h)?.split(',')[0].trim() : undefined);
  return {
    db,
    storage,
    ip: fwd('x-forwarded-for') || c.env?.incoming?.socket?.remoteAddress || 'unknown',
    https: (fwd('x-forwarded-proto') || new URL(c.req.url).protocol.replace(':', '')) === 'https',
    setupTokenHash: env.ADMIN_SETUP_TOKEN_HASH,
    publicOrigin: env.PUBLIC_ORIGIN,
  };
});

// Same security headers Cloudflare applies from public/_headers: { '/*': {...}, '/admin/*': {...}, ... }
const rules = {};
let current;
for (const line of readFileSync(join(root, 'public', '_headers'), 'utf8').split('\n')) {
  if (/^\//.test(line)) rules[(current = line.trim())] = {};
  else if (current && /^\s+\S+:/.test(line)) {
    const [k, v] = line.trim().split(/:\s(.+)/);
    rules[current][k] = v;
  }
}
const matches = (pattern, path) => (pattern.endsWith('/*') ? path.startsWith(pattern.slice(0, -1)) : path === pattern);
app.use('*', async (c, next) => {
  await next();
  if (c.req.path.startsWith('/api/') || c.req.path.startsWith('/media/')) return;
  for (const [pattern, hs] of Object.entries(rules)) {
    if (matches(pattern, c.req.path)) for (const [k, v] of Object.entries(hs)) c.res.headers.set(k, v);
  }
});
app.use('*', serveStatic({ root: dist }));
const indexHtml = () => readFileSync(join(dist, 'index.html'), 'utf8');
app.get('*', (c) => c.html(indexHtml())); // single-page app fallback

const port = Number(env.PORT || 8787);
serve({ fetch: app.fetch, port }, () => console.log(`Ojara Collection running on http://localhost:${port}`));

for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { db.close(); process.exit(0); });
