// Admin API. Every route except setup/login requires a signed-in admin.
import { Hono } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { z } from 'zod';
import { productOut, collectionOut, homeItemOut, getSettings } from '../lib/mappers.js';
import { rateLimit, clearRateLimit } from '../lib/rate-limit.js';
import { hashPassword, verifyPassword, randomToken, sha256Hex, safeEqual, DUMMY_HASH } from '../lib/security.js';
import { exportSql } from '../lib/backup.js';
import { invalidateCatalog } from '../lib/catalog.js';
import { readJson, fail } from '../lib/http.js';
import { COURIER, TRACKING_CODE } from '../../shared/courier.js';

const SESSION_HOURS = 12;
const isoIn = (h) => new Date(Date.now() + h * 3600_000).toISOString();

// ---------- input schemas ----------
const str = (max, min = 0) => z.string().trim().min(min).max(max);
const url = z.string().trim().max(500).refine((v) => v === '' || v.startsWith('/') || /^https:\/\//.test(v), 'Links must start with / or https://');
const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and dashes').max(100);
const password = z.string().min(10, 'Password must be at least 10 characters').max(200);

const ProductInput = z.object({
  slug,
  name: str(140, 2),
  category: str(60),
  gender: z.enum(['women', 'men', 'unisex']).default('women'),
  collection: z.string().max(60).optional().default(''),
  base_price: z.number().int().min(0).max(10_000_000),
  discount_percent: z.number().int().min(0).max(90).default(0),
  isFeatured: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  inStock: z.boolean().default(true),
  active: z.boolean().default(true),
  sizes: z.array(str(20, 1)).max(30).default([]),
  colors: z.array(str(40, 1)).max(30).default([]),
  images: z.array(url).max(12).default([]),
  description: str(4000).default(''),
});

const CollectionInput = z.object({
  id: slug, name: str(80, 1), description: str(500).default(''), image: url.default(''), active: z.boolean().default(true),
});

const HOME_SCHEMAS = {
  slide: z.object({
    title: str(80, 1), subtitle: str(300).default(''), ctaText: str(40).default(''), ctaLink: url.default(''),
    ctaBg: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#FFFFFF'), ctaTextColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#0A0A0A'),
    image: url, barLeftText: str(40).default(''), barLeftLink: url.default(''), barRightText: str(40).default(''), barRightLink: url.default(''),
  }),
  tile: z.object({ title: str(80, 1), link: url, image: url }),
  instagram: z.object({ image: url, link: url }),
};

const SETTINGS_SCHEMAS = {
  store_info: z.object({
    name: str(80, 1), tagline: str(160).default(''), est: str(10).default(''), address: str(200).default(''),
    phone: str(30).default(''), email: z.string().trim().email().max(120).or(z.literal('')), instagramHandle: str(60).default(''),
    hours: str(200).default(''),
    social: z.object({ instagram: url.default(''), facebook: url.default(''), tiktok: url.default('') }),
  }),
  shipping: z.object({
    valley: z.number().int().min(0).max(100_000), outsideValley: z.number().int().min(0).max(100_000),
    freeValleyAbove: z.number().int().min(0).max(10_000_000).nullable(),
  }),
  mid_banner: z.object({ title: str(80), subtitle: str(300), ctaText: str(40), ctaLink: url, image: url }),
  esewa: z.object({ id: str(40), name: str(80), instructions: str(600), qrImage: url.optional().default('') }),
};

const ORDER_STATUS = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
const PAYMENT_STATUS = ['unpaid', 'awaiting_verification', 'paid', 'refunded'];
const STATUS_TEXT = {
  confirmed: 'Order confirmed.', shipped: 'Order shipped.', delivered: 'Order delivered.', cancelled: 'Order cancelled.', pending: 'Order set back to pending.',
};

// ---------- helpers ----------
function sessionCookie(c) {
  const https = c.get('https');
  return { name: https ? '__Host-ojara_admin' : 'ojara_admin', opts: { path: '/', httpOnly: true, secure: https, sameSite: 'Strict' } };
}

async function startSession(c, adminId) {
  const db = c.get('db');
  const token = randomToken(32);
  await db.run('INSERT INTO sessions (id, admin_id, expires_at, user_agent) VALUES (?, ?, ?, ?)',
    await sha256Hex(token), adminId, isoIn(SESSION_HOURS), (c.req.header('user-agent') || '').slice(0, 200));
  await db.run("UPDATE admins SET last_login_at = datetime('now') WHERE id = ?", adminId);
  const { name, opts } = sessionCookie(c);
  setCookie(c, name, token, { ...opts, maxAge: SESSION_HOURS * 3600 });
}

// The signed-in admin's session, or null. Expired sessions are removed.
async function findSession(c) {
  const token = getCookie(c, sessionCookie(c).name);
  if (!token || token.length > 100) return null;
  const db = c.get('db');
  const id = await sha256Hex(token);
  const s = await db.get(`SELECT s.id, s.expires_at, a.id AS admin_id, a.email, a.name FROM sessions s
    JOIN admins a ON a.id = s.admin_id WHERE s.id = ?`, id);
  if (!s) return null;
  if (s.expires_at < new Date().toISOString()) {
    await db.run('DELETE FROM sessions WHERE id = ?', id);
    return null;
  }
  return { ...s, token };
}

const audit = (c, action, entity = '', entityId = '', details = '') =>
  c.get('db').run('INSERT INTO audit_log (admin_id, action, entity, entity_id, details) VALUES (?, ?, ?, ?, ?)',
    c.get('admin')?.id ?? null, action, entity, String(entityId), typeof details === 'string' ? details : JSON.stringify(details));

async function body(c, schema) {
  const parsed = schema.safeParse(await readJson(c));
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    throw Object.assign(new Error(`${i?.path?.join('.') || 'input'}: ${i?.message}`), { status: 400 });
  }
  return parsed.data;
}

const productRow = (p) => [p.slug, p.name, p.category, p.gender, p.collection || null, p.base_price, p.discount_percent,
  p.isFeatured, p.isBestSeller, p.isNewArrival, p.inStock, JSON.stringify(p.sizes), JSON.stringify(p.colors),
  JSON.stringify(p.images), p.description, p.active];

// ---------- routes ----------
export function adminRoutes() {
  const r = new Hono();

  // CSRF defence: every state-changing request must carry our custom header
  // and, when the browser sends an Origin, it must be this site.
  r.use('*', async (c, next) => {
    c.header('Cache-Control', 'no-store');
    c.header('X-Robots-Tag', 'noindex');
    if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
      const origin = c.req.header('origin');
      if (c.req.header('x-requested-with') !== 'ojara-admin') return fail(c, 403, 'Forbidden');
      if (origin && origin !== new URL(c.req.url).origin && origin !== c.get('publicOrigin')) return fail(c, 403, 'Forbidden');
    }
    await next();
    // Any change made in the admin shows on the site straight away.
    if (c.req.method !== 'GET' && c.res.status < 400) invalidateCatalog(c.get('db'));
  });

  r.onError((e, c) => {
    if (e.status === 400) return fail(c, 400, e.message);
    if (String(e?.message).includes('UNIQUE')) return fail(c, 409, 'That already exists (the slug, id or email must be unique).');
    console.error(e);
    return fail(c, 500, 'Something went wrong. Please try again.');
  });

  // ----- first-time setup: create the first admin with the one-time setup token
  r.get('/setup-status', async (c) => {
    const row = await c.get('db').get('SELECT COUNT(*) AS n FROM admins');
    return c.json({ needsSetup: row.n === 0 });
  });

  r.post('/setup', async (c) => {
    const db = c.get('db');
    if (!(await rateLimit(db, 'setup', c.get('ip'), 10, 900))) return fail(c, 429, 'Too many attempts. Wait 15 minutes.');
    const input = await body(c, z.object({ token: z.string().max(200), name: str(80, 1), email: z.string().trim().email().max(120), password }));
    const expected = c.get('setupTokenHash');
    if (!expected || !safeEqual(await sha256Hex(input.token), expected)) return fail(c, 403, 'Setup token is wrong.');
    const { n } = await db.get('SELECT COUNT(*) AS n FROM admins');
    if (n > 0) return fail(c, 409, 'Setup is already done. Sign in instead.');
    const { lastId } = await db.run('INSERT INTO admins (email, name, password_hash) VALUES (?, ?, ?)', input.email, input.name, await hashPassword(input.password));
    c.set('admin', { id: lastId });
    await audit(c, 'setup', 'admin', lastId);
    await startSession(c, lastId);
    return c.json({ ok: true });
  });

  r.post('/login', async (c) => {
    const db = c.get('db');
    const input = await body(c, z.object({ email: z.string().trim().toLowerCase().max(120), password: z.string().max(200) }));
    const ipOk = await rateLimit(db, 'login-ip', c.get('ip'), 20, 900);
    const emailOk = await rateLimit(db, 'login-email', input.email, 5, 900);
    if (!ipOk || !emailOk) return fail(c, 429, 'Too many sign-in attempts. Wait 15 minutes and try again.');
    const admin = await db.get('SELECT id, password_hash FROM admins WHERE email = ?', input.email);
    const ok = await verifyPassword(input.password, admin?.password_hash || DUMMY_HASH);
    if (!admin || !ok) return fail(c, 401, 'Email or password is wrong.');
    await clearRateLimit(db, 'login-email', input.email);
    c.set('admin', { id: admin.id });
    await audit(c, 'login', 'admin', admin.id);
    await startSession(c, admin.id);
    return c.json({ ok: true });
  });

  // Who is signed in (always 200, so the admin panel's first check never logs an error).
  r.get('/session', async (c) => {
    const s = await findSession(c);
    if (s) return c.json({ admin: { id: s.admin_id, email: s.email, name: s.name }, needsSetup: false });
    const { n } = await c.get('db').get('SELECT COUNT(*) AS n FROM admins');
    return c.json({ admin: null, needsSetup: n === 0 });
  });

  // ----- everything below needs a valid session
  r.use('*', async (c, next) => {
    const { name, opts } = sessionCookie(c);
    const s = await findSession(c);
    if (!s) {
      if (getCookie(c, name)) deleteCookie(c, name, opts);
      return fail(c, 401, 'Your session expired. Please sign in again.');
    }
    // Sliding expiry: renew when less than half the session is left.
    if (new Date(s.expires_at) - Date.now() < (SESSION_HOURS / 2) * 3600_000) {
      await c.get('db').run('UPDATE sessions SET expires_at = ? WHERE id = ?', isoIn(SESSION_HOURS), s.id);
      setCookie(c, name, s.token, { ...opts, maxAge: SESSION_HOURS * 3600 });
    }
    c.set('admin', { id: s.admin_id, email: s.email, name: s.name });
    c.set('sessionId', s.id);
    await next();
  });

  r.get('/me', (c) => c.json(c.get('admin')));

  r.post('/logout', async (c) => {
    await c.get('db').run('DELETE FROM sessions WHERE id = ?', c.get('sessionId'));
    const { name, opts } = sessionCookie(c);
    deleteCookie(c, name, opts);
    return c.json({ ok: true });
  });

  r.post('/password', async (c) => {
    const db = c.get('db');
    const input = await body(c, z.object({ current: z.string().max(200), next: password }));
    const me = await db.get('SELECT password_hash FROM admins WHERE id = ?', c.get('admin').id);
    if (!(await verifyPassword(input.current, me.password_hash))) return fail(c, 400, 'Current password is wrong.');
    await db.batch([
      ['UPDATE admins SET password_hash = ? WHERE id = ?', [await hashPassword(input.next), c.get('admin').id]],
      ['DELETE FROM sessions WHERE admin_id = ? AND id != ?', [c.get('admin').id, c.get('sessionId')]],
    ]);
    await audit(c, 'change_password', 'admin', c.get('admin').id);
    return c.json({ ok: true });
  });

  // ----- dashboard
  r.get('/dashboard', async (c) => {
    const db = c.get('db');
    const [counts, month, recent] = await Promise.all([
      db.get(`SELECT
        (SELECT COUNT(*) FROM orders WHERE status = 'pending') AS pending_orders,
        (SELECT COUNT(*) FROM orders WHERE payment_status = 'awaiting_verification' AND status != 'cancelled') AS awaiting_payment,
        (SELECT COUNT(*) FROM orders WHERE status IN ('confirmed','shipped')) AS in_progress,
        (SELECT COUNT(*) FROM messages WHERE is_read = 0) AS unread_messages,
        (SELECT COUNT(*) FROM products WHERE active = 1) AS live_products,
        (SELECT COUNT(*) FROM products WHERE active = 1 AND in_stock = 0) AS out_of_stock`),
      db.get(`SELECT COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue FROM orders
        WHERE status != 'cancelled' AND created_at >= date('now', 'start of month')`),
      db.all(`SELECT id, order_number, customer_name, total, status, payment_method, payment_status, created_at
        FROM orders ORDER BY id DESC LIMIT 8`),
    ]);
    return c.json({ counts, month, recent });
  });

  // ----- orders
  r.get('/orders', async (c) => {
    const db = c.get('db');
    const status = c.req.query('status');
    const q = (c.req.query('q') || '').trim().slice(0, 80);
    const page = Math.max(1, Number(c.req.query('page')) || 1);
    const where = [], params = [];
    if (status === 'awaiting_payment') where.push("payment_status = 'awaiting_verification' AND status != 'cancelled'");
    else if (ORDER_STATUS.includes(status)) { where.push('status = ?'); params.push(status); }
    if (q) { where.push('(order_number LIKE ? OR customer_name LIKE ? OR phone LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
    const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [rows, total] = await Promise.all([
      db.all(`SELECT id, order_number, customer_name, phone, region, total, status, payment_method, payment_status, created_at,
        (SELECT SUM(quantity) FROM order_items WHERE order_id = orders.id) AS item_count
        FROM orders ${w} ORDER BY id DESC LIMIT 25 OFFSET ?`, ...params, (page - 1) * 25),
      db.get(`SELECT COUNT(*) AS n FROM orders ${w}`, ...params),
    ]);
    return c.json({ orders: rows, total: total.n, page, pageSize: 25 });
  });

  r.get('/orders/:id', async (c) => {
    const db = c.get('db');
    const o = await db.get('SELECT * FROM orders WHERE id = ?', Number(c.req.param('id')));
    if (!o) return fail(c, 404, 'Order not found.');
    const [items, events] = await Promise.all([
      db.all('SELECT * FROM order_items WHERE order_id = ?', o.id),
      db.all(`SELECT e.*, a.name AS admin_name FROM order_events e LEFT JOIN admins a ON a.id = e.admin_id
        WHERE e.order_id = ? ORDER BY e.id`, o.id),
    ]);
    return c.json({ ...o, items, events });
  });

  r.patch('/orders/:id', async (c) => {
    const db = c.get('db');
    const id = Number(c.req.param('id'));
    const input = await body(c, z.object({
      status: z.enum(ORDER_STATUS).optional(),
      payment_status: z.enum(PAYMENT_STATUS).optional(),
      admin_note: str(2000).optional(),
      tracking_code: z.string().trim().toUpperCase().refine((v) => v === '' || TRACKING_CODE.test(v), 'Tracking codes use only letters, numbers and dashes, like KTMKTM12345-1234567').optional(),
      note: str(500).optional().default(''), // shown to the customer on Track Your Order
    }));
    const o = await db.get('SELECT * FROM orders WHERE id = ?', id);
    if (!o) return fail(c, 404, 'Order not found.');
    const stmts = [];
    const sets = [], params = [];
    for (const k of ['status', 'payment_status', 'admin_note', 'tracking_code']) if (input[k] !== undefined && input[k] !== o[k]) { sets.push(`${k} = ?`); params.push(input[k]); }
    if (sets.length) stmts.push([`UPDATE orders SET ${sets.join(', ')}, updated_at = datetime('now') WHERE id = ?`, [...params, id]]);
    const adminId = c.get('admin').id;
    const shippedWithCode = input.status === 'shipped' && (input.tracking_code ?? o.tracking_code);
    const statusText = shippedWithCode ? `Order shipped with ${COURIER}.` : STATUS_TEXT[input.status];
    if (input.status && input.status !== o.status)
      stmts.push(['INSERT INTO order_events (order_id, status, note, admin_id) VALUES (?, ?, ?, ?)', [id, input.status, input.note || statusText, adminId]]);
    else if (input.note)
      stmts.push(['INSERT INTO order_events (order_id, status, note, admin_id) VALUES (?, ?, ?, ?)', [id, input.status || o.status, input.note, adminId]]);
    if (input.payment_status && input.payment_status !== o.payment_status && input.payment_status === 'paid')
      stmts.push(['INSERT INTO order_events (order_id, status, note, admin_id) VALUES (?, ?, ?, ?)', [id, input.status || o.status, 'Payment received.', adminId]]);
    if (stmts.length) await db.batch(stmts);
    await audit(c, 'update_order', 'order', o.order_number, input);
    return c.json({ ok: true });
  });

  // ----- products
  r.get('/products', async (c) => {
    const rows = await c.get('db').all('SELECT * FROM products ORDER BY sort_order, created_at');
    return c.json(rows.map(productOut));
  });

  r.get('/products/:id', async (c) => {
    const row = await c.get('db').get('SELECT * FROM products WHERE id = ?', c.req.param('id'));
    return row ? c.json(productOut(row)) : fail(c, 404, 'Product not found.');
  });

  r.post('/products', async (c) => {
    const db = c.get('db');
    const p = await body(c, ProductInput);
    const id = `p-${randomToken(6)}`;
    const { m } = await db.get('SELECT COALESCE(MAX(sort_order), -1) + 1 AS m FROM products');
    await db.run(`INSERT INTO products (slug, name, category, gender, collection_id, base_price, discount_percent, is_featured, is_best_seller,
      is_new_arrival, in_stock, sizes, colors, images, description, active, id, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ...productRow(p), id, m);
    await audit(c, 'create_product', 'product', id, p.name);
    return c.json({ id }, 201);
  });

  r.put('/products/:id', async (c) => {
    const db = c.get('db');
    const p = await body(c, ProductInput);
    const { changes } = await db.run(`UPDATE products SET slug = ?, name = ?, category = ?, gender = ?, collection_id = ?, base_price = ?,
      discount_percent = ?, is_featured = ?, is_best_seller = ?, is_new_arrival = ?, in_stock = ?, sizes = ?, colors = ?, images = ?,
      description = ?, active = ?, updated_at = datetime('now') WHERE id = ?`, ...productRow(p), c.req.param('id'));
    if (!changes) return fail(c, 404, 'Product not found.');
    await audit(c, 'update_product', 'product', c.req.param('id'), p.name);
    return c.json({ ok: true });
  });

  r.delete('/products/:id', async (c) => {
    const { changes } = await c.get('db').run('DELETE FROM products WHERE id = ?', c.req.param('id'));
    if (!changes) return fail(c, 404, 'Product not found.');
    await audit(c, 'delete_product', 'product', c.req.param('id'));
    return c.json({ ok: true });
  });

  // ----- image uploads (checked by file signature, not by the name the browser sends)
  r.post('/uploads', async (c) => {
    const form = await c.req.parseBody().catch(() => ({}));
    const file = form.file;
    if (!(file instanceof File)) return fail(c, 400, 'Choose an image to upload.');
    if (file.size > 8 * 1024 * 1024) return fail(c, 413, 'Images must be 8 MB or smaller.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const ext = sniffImage(bytes);
    if (!ext) return fail(c, 415, 'Only JPG, PNG, WebP or AVIF images are allowed.');
    const folder = /^(products|home|brand)$/.test(String(form.folder)) ? form.folder : 'products';
    const key = `${folder}/${new Date().toISOString().slice(0, 7)}/${randomToken(12).toLowerCase().replace(/[^a-z0-9]/g, 'x')}.${ext}`;
    await c.get('storage').put(key, bytes, { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', avif: 'image/avif' }[ext]);
    await audit(c, 'upload', 'media', key);
    return c.json({ url: `/media/${key}` }, 201);
  });

  // ----- collections
  r.get('/collections', async (c) => c.json((await c.get('db').all('SELECT * FROM collections ORDER BY sort_order')).map(collectionOut)));
  r.post('/collections', async (c) => {
    const db = c.get('db');
    const x = await body(c, CollectionInput);
    const { m } = await db.get('SELECT COALESCE(MAX(sort_order), -1) + 1 AS m FROM collections');
    await db.run('INSERT INTO collections (id, name, description, image, active, sort_order) VALUES (?, ?, ?, ?, ?, ?)', x.id, x.name, x.description, x.image, x.active, m);
    await audit(c, 'create_collection', 'collection', x.id);
    return c.json({ id: x.id }, 201);
  });
  r.put('/collections/:id', async (c) => {
    const x = await body(c, CollectionInput.omit({ id: true }));
    const { changes } = await c.get('db').run('UPDATE collections SET name = ?, description = ?, image = ?, active = ? WHERE id = ?', x.name, x.description, x.image, x.active, c.req.param('id'));
    if (!changes) return fail(c, 404, 'Collection not found.');
    await audit(c, 'update_collection', 'collection', c.req.param('id'));
    return c.json({ ok: true });
  });
  r.delete('/collections/:id', async (c) => {
    await c.get('db').run('DELETE FROM collections WHERE id = ?', c.req.param('id'));
    await audit(c, 'delete_collection', 'collection', c.req.param('id'));
    return c.json({ ok: true });
  });

  // ----- homepage blocks
  r.get('/home', async (c) => c.json((await c.get('db').all('SELECT * FROM home_items ORDER BY kind, sort_order')).map(homeItemOut)));
  r.post('/home', async (c) => {
    const db = c.get('db');
    const raw = await readJson(c);
    const kind = raw?.kind;
    if (!HOME_SCHEMAS[kind]) return fail(c, 400, 'Unknown block type.');
    const data = await parseWith(HOME_SCHEMAS[kind], raw);
    const id = `${kind}-${randomToken(6)}`;
    const { m } = await db.get('SELECT COALESCE(MAX(sort_order), -1) + 1 AS m FROM home_items WHERE kind = ?', kind);
    await db.run('INSERT INTO home_items (id, kind, data, sort_order, active) VALUES (?, ?, ?, ?, ?)', id, kind, JSON.stringify(data), m, raw.active !== false);
    await audit(c, 'create_home_item', kind, id);
    return c.json({ id }, 201);
  });
  r.put('/home/:id', async (c) => {
    const db = c.get('db');
    const row = await db.get('SELECT kind FROM home_items WHERE id = ?', c.req.param('id'));
    if (!row) return fail(c, 404, 'Block not found.');
    const raw = await readJson(c);
    const data = await parseWith(HOME_SCHEMAS[row.kind], raw);
    await db.run('UPDATE home_items SET data = ?, active = ? WHERE id = ?', JSON.stringify(data), raw?.active !== false, c.req.param('id'));
    await audit(c, 'update_home_item', row.kind, c.req.param('id'));
    return c.json({ ok: true });
  });
  r.delete('/home/:id', async (c) => {
    await c.get('db').run('DELETE FROM home_items WHERE id = ?', c.req.param('id'));
    await audit(c, 'delete_home_item', 'home', c.req.param('id'));
    return c.json({ ok: true });
  });

  // ----- drag-free reordering: send the ids in the new order
  r.post('/reorder', async (c) => {
    const input = await body(c, z.object({ table: z.enum(['products', 'collections', 'home_items']), ids: z.array(z.string().max(80)).min(1).max(500) }));
    await c.get('db').batch(input.ids.map((id, i) => [`UPDATE ${input.table} SET sort_order = ? WHERE id = ?`, [i, id]]));
    await audit(c, 'reorder', input.table);
    return c.json({ ok: true });
  });

  // ----- store settings
  r.get('/settings', async (c) => c.json(await getSettings(c.get('db'))));
  r.put('/settings/:key', async (c) => {
    const key = c.req.param('key');
    if (!SETTINGS_SCHEMAS[key]) return fail(c, 404, 'Unknown setting.');
    const value = await body(c, SETTINGS_SCHEMAS[key]);
    await c.get('db').run(`INSERT INTO settings (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`, key, JSON.stringify(value));
    await audit(c, 'update_settings', 'settings', key);
    return c.json({ ok: true });
  });

  // ----- contact messages
  r.get('/messages', async (c) => c.json(await c.get('db').all('SELECT * FROM messages ORDER BY id DESC LIMIT 200')));
  r.patch('/messages/:id', async (c) => {
    const input = await body(c, z.object({ is_read: z.boolean() }));
    await c.get('db').run('UPDATE messages SET is_read = ? WHERE id = ?', input.is_read, Number(c.req.param('id')));
    return c.json({ ok: true });
  });
  r.delete('/messages/:id', async (c) => {
    await c.get('db').run('DELETE FROM messages WHERE id = ?', Number(c.req.param('id')));
    await audit(c, 'delete_message', 'message', c.req.param('id'));
    return c.json({ ok: true });
  });

  // ----- admin accounts
  r.get('/admins', async (c) => c.json(await c.get('db').all('SELECT id, email, name, created_at, last_login_at FROM admins ORDER BY id')));
  r.post('/admins', async (c) => {
    const x = await body(c, z.object({ name: str(80, 1), email: z.string().trim().email().max(120), password }));
    const { lastId } = await c.get('db').run('INSERT INTO admins (email, name, password_hash) VALUES (?, ?, ?)', x.email, x.name, await hashPassword(x.password));
    await audit(c, 'create_admin', 'admin', lastId, x.email);
    return c.json({ id: lastId }, 201);
  });
  r.delete('/admins/:id', async (c) => {
    const id = Number(c.req.param('id'));
    if (id === c.get('admin').id) return fail(c, 400, "You can't remove your own account.");
    await c.get('db').run('DELETE FROM admins WHERE id = ?', id);
    await audit(c, 'delete_admin', 'admin', id);
    return c.json({ ok: true });
  });

  r.get('/audit', async (c) => c.json(await c.get('db').all(`SELECT l.*, a.name AS admin_name FROM audit_log l
    LEFT JOIN admins a ON a.id = l.admin_id ORDER BY l.id DESC LIMIT 200`)));

  // ----- backup (download a .sql file you can restore on any host)
  r.get('/backup', async (c) => {
    const sql = await exportSql(c.get('db'));
    await audit(c, 'backup');
    return new Response(sql, {
      headers: {
        'Content-Type': 'application/sql; charset=utf-8',
        'Content-Disposition': `attachment; filename="ojara-backup-${new Date().toISOString().slice(0, 10)}.sql"`,
        'Cache-Control': 'no-store',
      },
    });
  });

  return r;
}

async function parseWith(schema, raw) {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    throw Object.assign(new Error(`${i?.path?.join('.') || 'input'}: ${i?.message}`), { status: 400 });
  }
  return parsed.data;
}

function sniffImage(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png';
  const ascii = (from, to) => String.fromCharCode(...b.slice(from, to));
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'webp';
  if (ascii(4, 8) === 'ftyp' && /avi[fs]/.test(ascii(8, 12))) return 'avif';
  return null;
}
