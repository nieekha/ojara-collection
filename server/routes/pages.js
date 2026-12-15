// Storefront pages, sitemap.xml and robots.txt. Each page is the built
// index.html with its own title, description, social preview and structured
// data written in, plus the catalog, so search engines and link previews see
// real content and shoppers get a correct first paint without a second request.
import { Hono } from 'hono';
import { buildCatalog } from '../lib/catalog.js';
import { pageMeta, renderHead, injectHead, jsonForHtml } from '../../shared/seo.js';

const POLICY_PATHS = ['/faq', '/policies/privacy-policy', '/policies/shipping-policy', '/policies/exchange-refund-policy'];
const originOf = (c) => c.get('publicOrigin') || new URL(c.req.url).origin;

/** @param {(c) => Promise<string>} loadIndexHtml returns the built index.html */
export function pageRoutes(loadIndexHtml) {
  const r = new Hono();

  r.get('/robots.txt', (c) => {
    c.header('Cache-Control', 'public, max-age=3600');
    return c.text(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${originOf(c)}/sitemap.xml\n`);
  });

  r.get('/sitemap.xml', async (c) => {
    const origin = originOf(c);
    const cat = await buildCatalog(c.get('db'));
    const day = (s) => (s ? String(s).slice(0, 10) : undefined);
    const urls = [
      { loc: '/', priority: '1.0' },
      { loc: '/shop', priority: '0.9' },
      ...cat.collections.map((x) => ({ loc: `/shop?collection=${encodeURIComponent(x.id)}`, priority: '0.7' })),
      ...cat.products.map((p) => ({ loc: `/products/${encodeURIComponent(p.slug)}`, lastmod: day(p.updatedAt || p.createdAt), priority: '0.8' })),
      { loc: '/contact', priority: '0.5' },
      ...POLICY_PATHS.map((loc) => ({ loc, priority: '0.3' })),
    ];
    const xmlEsc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const body = urls.map((u) => `  <url><loc>${xmlEsc(origin + u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}<priority>${u.priority}</priority></url>`).join('\n');
    c.header('Content-Type', 'application/xml; charset=utf-8');
    c.header('Cache-Control', 'public, max-age=3600');
    return c.body(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`);
  });

  r.get('*', async (c) => {
    const url = new URL(c.req.url);
    const html = await loadIndexHtml(c);
    let cat;
    try { cat = await buildCatalog(c.get('db')); } catch (e) {
      console.error(e);
      return c.html(html); // database trouble: still serve the shop (it falls back to its bundled catalog)
    }
    const meta = pageMeta(url.pathname, url.search, cat);
    const out = injectHead(html, renderHead(meta, originOf(c), jsonForHtml(cat)));
    c.header('Cache-Control', 'no-cache');
    return c.html(out, meta.status);
  });

  return r;
}
