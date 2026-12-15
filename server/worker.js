// Cloudflare Workers entry. wrangler.jsonc sends the API, uploaded images and
// storefront pages here; JS/CSS bundles and product photos are served straight
// from the built site in dist/ without running any code.
import { createApp } from './app.js';
import { d1Adapter } from './db/d1.js';
import { r2Storage } from './storage/r2.js';
import { parseHeaders } from './lib/headers.js';
import headersText from '../public/_headers';

const headerRules = parseHeaders(headersText);
let cached;
let indexHtml; // the built index.html, read once per isolate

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
}, {
  headerRules,
  indexHtml: async (c) => {
    if (!indexHtml) {
      const res = await c.env.ASSETS.fetch(new Request(new URL('/', c.req.url)));
      indexHtml = await res.text();
    }
    return indexHtml;
  },
});

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    // Anything that looks like a file (and isn't an upload) is a static asset.
    if (!pathname.startsWith('/media/') && !pathname.startsWith('/api/') && /\.[a-z0-9]{2,5}$/i.test(pathname)
      && pathname !== '/robots.txt' && pathname !== '/sitemap.xml') {
      return env.ASSETS.fetch(request);
    }
    return app.fetch(request, env, ctx);
  },
};
