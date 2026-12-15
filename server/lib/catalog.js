// Everything the storefront shows, in one object. Used by /api/catalog, by the
// pages (embedded in the HTML so the shop renders without a second request)
// and by the sitemap. Kept in memory for a few seconds so busy pages don't
// query the database on every view; any admin change clears it at once.
import { productOut, collectionOut, homeItemOut, getSettings } from './mappers.js';

const TTL_MS = 15_000;
const memo = new WeakMap(); // db -> { at, promise }

export function buildCatalog(db) {
  const hit = memo.get(db);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.promise;
  const promise = load(db).catch((e) => { memo.delete(db); throw e; });
  memo.set(db, { at: Date.now(), promise });
  return promise;
}

export const invalidateCatalog = (db) => memo.delete(db);

async function load(db) {
  const [settings, products, collections, home] = await Promise.all([
    getSettings(db),
    db.all('SELECT * FROM products WHERE active = 1 ORDER BY sort_order, created_at'),
    db.all('SELECT * FROM collections WHERE active = 1 ORDER BY sort_order'),
    db.all('SELECT * FROM home_items WHERE active = 1 ORDER BY kind, sort_order'),
  ]);
  const items = home.map(homeItemOut);
  return {
    store: { ...settings.store_info, shipping: settings.shipping },
    esewa: settings.esewa,
    midBanner: settings.mid_banner,
    collections: collections.map(collectionOut),
    products: products.map(productOut),
    slides: items.filter((i) => i.kind === 'slide'),
    tiles: items.filter((i) => i.kind === 'tile'),
    instagram: items.filter((i) => i.kind === 'instagram'),
  };
}
