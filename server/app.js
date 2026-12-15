// The whole backend, independent of where it runs. server/worker.js (Cloudflare)
// and server/node.js (VPS / cPanel) only plug in the database, image storage
// and a few environment details.
import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import { bodyLimit } from 'hono/body-limit';
import { publicRoutes, mediaRoute } from './routes/public.js';
import { adminRoutes } from './routes/admin.js';
import { pageRoutes } from './routes/pages.js';
import { headersFor } from './lib/headers.js';
import { migrate } from './db/migrate.js';

/**
 * @param {(c) => { db, storage, ip: string, https: boolean, setupTokenHash?: string, publicOrigin?: string }} resolve
 * @param {{ indexHtml: (c) => Promise<string>, headerRules: Array }} site the built index.html and the rules from public/_headers
 */
export function createApp(resolve, site) {
  const app = new Hono();
  const migrated = new WeakMap(); // one migration check per database connection

  app.use('*', async (c, next) => {
    const ctx = resolve(c);
    if (!migrated.has(ctx.db)) migrated.set(ctx.db, migrate(ctx.db).catch((e) => { migrated.delete(ctx.db); throw e; }));
    await migrated.get(ctx.db);
    for (const [k, v] of Object.entries(ctx)) c.set(k, v);
    await next();
  });

  app.use('/api/*', secureHeaders({ crossOriginResourcePolicy: 'same-origin' }));
  app.use('/api/*', async (c, next) => {
    // 10 MB for image uploads, 1 MB for everything else.
    const max = c.req.path === '/api/admin/uploads' ? 10 * 1024 * 1024 : 1024 * 1024;
    return bodyLimit({ maxSize: max, onError: (c) => c.json({ error: 'Request too large.' }, 413) })(c, next);
  });

  app.get('/api/health', async (c) => {
    await c.get('db').get('SELECT 1 AS ok');
    return c.json({ ok: true, db: c.get('db').kind, time: new Date().toISOString() });
  });
  app.route('/api', publicRoutes());
  app.route('/api/admin', adminRoutes());
  app.route('/media', mediaRoute());
  app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404));

  // Storefront pages, sitemap.xml and robots.txt, with the same headers as static files.
  app.use('*', async (c, next) => {
    await next();
    if (c.req.path.startsWith('/api/') || c.req.path.startsWith('/media/')) return;
    for (const [k, v] of Object.entries(headersFor(site.headerRules, c.req.path))) if (!c.res.headers.has(k) || k !== 'Cache-Control') c.res.headers.set(k, v);
  });
  // The admin panel is a plain single-page app: no SEO, never indexed.
  app.get('/admin', async (c) => c.html(await site.indexHtml(c)));
  app.get('/admin/*', async (c) => c.html(await site.indexHtml(c)));
  app.route('/', pageRoutes(site.indexHtml));

  app.onError((e, c) => {
    console.error(e);
    return c.json({ error: 'Something went wrong. Please try again.' }, 500);
  });
  return app;
}
