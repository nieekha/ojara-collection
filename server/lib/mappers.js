// Converts database rows to the shapes the storefront and admin use.
const json = (v, fallback) => { try { return JSON.parse(v); } catch { return fallback; } };

export const productOut = (r) => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  category: r.category,
  gender: r.gender,
  collection: r.collection_id || '',
  base_price: r.base_price,
  discount_percent: r.discount_percent,
  isFeatured: !!r.is_featured,
  isBestSeller: !!r.is_best_seller,
  isNewArrival: !!r.is_new_arrival,
  inStock: !!r.in_stock,
  sizes: json(r.sizes, []),
  colors: json(r.colors, []),
  images: json(r.images, []),
  description: r.description,
  active: !!r.active,
  sortOrder: r.sort_order,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export const collectionOut = (r) => ({
  id: r.id, name: r.name, description: r.description, image: r.image, active: !!r.active, sortOrder: r.sort_order,
});

export const homeItemOut = (r) => ({ id: r.id, kind: r.kind, active: !!r.active, sortOrder: r.sort_order, ...json(r.data, {}) });

export const priceOf = (p) =>
  p.discount_percent ? Math.round(p.base_price * (1 - p.discount_percent / 100)) : p.base_price;

export async function getSettings(db) {
  const rows = await db.all('SELECT key, value FROM settings');
  return Object.fromEntries(rows.map((r) => [r.key, json(r.value, {})]));
}
