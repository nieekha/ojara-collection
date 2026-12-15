// The whole backend, independent of where it runs. server/worker.js (Cloudflare)
// and server/node.js (VPS / cPanel) only plug in the database, image storage
// and a few environment details.
import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import { bodyLimit } from 'hono/body-limit';
import { publicRoutes, mediaRoute } from './routes/public.js';
import { adminRoutes } from './routes/admin.js';
import { migrate } from './db/migrate.js';

/**
 * @param {(c) => { db, storage, ip: string, https: boolean, setupTokenHash?: string, publicOrigin?: string }} resolve
 */
export function createApp(resolve) {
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

  app.onError((e, c) => {
    console.error(e);
    return c.json({ error: 'Something went wrong. Please try again.' }, 500);
  });
  return app;
}
