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
import { Hono } from 'hono';
import { createApp } from './app.js';
import { parseHeaders, headersFor } from './lib/headers.js';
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

const headerRules = parseHeaders(readFileSync(join(root, 'public', '_headers'), 'utf8'));
let indexHtml;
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
}, {
  headerRules,
  // Read once; restart the app after a new build (cPanel: "Restart", pm2: "pm2 restart").
  indexHtml: async () => (indexHtml ??= readFileSync(join(dist, 'index.html'), 'utf8')),
});

// Static files (bundles, product photos, logos), with the same headers Cloudflare applies.
const serveFiles = serveStatic({ root: dist, index: '' });
const outer = new Hono();
outer.use('*', async (c, next) => {
  const p = c.req.path;
  if (p.startsWith('/api/') || p.startsWith('/media/') || !/\.[a-z0-9]{2,5}$/i.test(p) || p === '/robots.txt' || p === '/sitemap.xml') return next();
  const res = await serveFiles(c, async () => {});
  if (!res) return next();
  for (const [k, v] of Object.entries(headersFor(headerRules, p))) res.headers.set(k, v);
  return res;
});
outer.route('/', app);

const port = Number(env.PORT || 8787);
serve({ fetch: outer.fetch, port }, () => console.log(`Ojara Collection running on http://localhost:${port}`));

for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { db.close(); process.exit(0); });
