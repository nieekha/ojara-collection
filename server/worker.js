// Cloudflare Workers entry. wrangler.jsonc sends /api/* and /media/* here;
// everything else is served straight from the built site in dist/.
import { createApp } from './app.js';
import { d1Adapter } from './db/d1.js';
import { r2Storage } from './storage/r2.js';

let cached;
const app = createApp((c) => {
  if (!cached || cached.env !== c.env) {
    cached = { env: c.env, db: d1Adapter(c.env.DB), storage: r2Storage(c.env.MEDIA) };
  }
  return {
    db: cached.db,
    storage: cached.storage,
    ip: c.req.header('cf-connecting-ip') || 'unknown',
    https: new URL(c.req.url).protocol === 'https:',
    setupTokenHash: c.env.ADMIN_SETUP_TOKEN_HASH,
    publicOrigin: c.env.PUBLIC_ORIGIN,
  };
});

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/api/') || pathname.startsWith('/media/')) return app.fetch(request, env, ctx);
    return env.ASSETS.fetch(request);
  },
};
