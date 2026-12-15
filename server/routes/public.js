// Storefront API: catalog, checkout, order tracking, contact form, images.
import { Hono } from 'hono';
import { z } from 'zod';
import { productOut, collectionOut, homeItemOut, priceOf, getSettings } from '../lib/mappers.js';
import { rateLimit } from '../lib/rate-limit.js';
import { orderNumber } from '../lib/security.js';
import { readJson, fail } from '../lib/http.js';

const phone = z.string().trim().transform((s) => s.replace(/[\s-]/g, '')).pipe(z.string().regex(/^\+?\d{7,15}$/, 'Enter a valid phone number'));

const OrderInput = z.object({
  customer: z.object({
    name: z.string().trim().min(2, 'Enter your full name').max(80, 'Name is too long'),
    phone,
    address: z.string().trim().min(5, 'Enter your full delivery address').max(300, 'Address is too long'),
    region: z.enum(['valley', 'outside']),
    note: z.string().trim().max(500).optional().default(''),
  }),
  paymentMethod: z.enum(['cod', 'esewa']),
  items: z.array(z.object({
    productId: z.string().min(1).max(80),
    size: z.string().max(20).optional().default(''),
    color: z.string().max(40).optional().default(''),
    quantity: z.number().int().min(1).max(20, 'You can order up to 20 of one item. Call us for bulk orders.'),
  })).min(1, 'Your bag is empty').max(30, 'Too many different items in one order'),
  website: z.string().max(0).optional(), // honeypot: bots fill it, people never see it
});

const TrackInput = z.object({ orderNumber: z.string().trim().toUpperCase().max(20), phone });

const ContactInput = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(80, 'Name is too long'),
  email: z.string().trim().email('Enter a valid email address').max(120),
  message: z.string().trim().min(5, 'Write a little more in your message').max(3000, 'Message is too long'),
  website: z.string().max(0).optional(),
});

export function publicRoutes() {
  const api = new Hono();

  // Everything the storefront needs in one cached response.
  api.get('/catalog', async (c) => {
    const db = c.get('db');
    const [settings, products, collections, home] = await Promise.all([
      getSettings(db),
      db.all('SELECT * FROM products WHERE active = 1 ORDER BY sort_order, created_at'),
      db.all('SELECT * FROM collections WHERE active = 1 ORDER BY sort_order'),
      db.all('SELECT * FROM home_items WHERE active = 1 ORDER BY kind, sort_order'),
    ]);
    const items = home.map(homeItemOut);
    c.header('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
    return c.json({
      store: { ...settings.store_info, shipping: settings.shipping },
      esewa: settings.esewa,
      midBanner: settings.mid_banner,
      collections: collections.map(collectionOut),
      products: products.map(productOut),
      slides: items.filter((i) => i.kind === 'slide'),
      tiles: items.filter((i) => i.kind === 'tile'),
      instagram: items.filter((i) => i.kind === 'instagram'),
    });
  });

  // Checkout. Prices, shipping and totals are always worked out here from the
  // database; nothing the browser sends about money is trusted.
  api.post('/orders', async (c) => {
    const db = c.get('db');
    if (!(await rateLimit(db, 'order', c.get('ip'), 10, 3600))) return fail(c, 429, 'Too many orders from this connection. Please call us to complete your order.');
    const input = OrderInput.safeParse(await readJson(c));
    if (!input.success) return fail(c, 400, input.error.issues[0]?.message || 'Please check your details.');
    const { customer, paymentMethod, items, website } = input.data;
    if (website) return fail(c, 400, 'Please check your details.');

    const ids = [...new Set(items.map((i) => i.productId))];
    const rows = await db.all(`SELECT * FROM products WHERE active = 1 AND id IN (${ids.map(() => '?').join(',')})`, ...ids);
    const byId = new Map(rows.map((r) => [r.id, productOut(r)]));

    const lines = [];
    for (const it of items) {
      const p = byId.get(it.productId);
      if (!p) return fail(c, 409, 'An item in your bag is no longer available. Please refresh and try again.');
      if (!p.inStock) return fail(c, 409, `${p.name} is out of stock.`);
      if (p.sizes.length && !p.sizes.includes(it.size)) return fail(c, 400, `Choose a size for ${p.name}.`);
      if (p.colors.length && !p.colors.includes(it.color)) return fail(c, 400, `Choose a color for ${p.name}.`);
      lines.push({ p, ...it, unit: priceOf(p) });
    }

    const { shipping } = await getSettings(db);
    const subtotal = lines.reduce((s, l) => s + l.unit * l.quantity, 0);
    const shippingFee = customer.region === 'valley'
      ? (subtotal >= (shipping.freeValleyAbove ?? Infinity) ? 0 : shipping.valley)
      : shipping.outsideValley;
    const total = subtotal + shippingFee;
    const paymentStatus = paymentMethod === 'esewa' ? 'awaiting_verification' : 'unpaid';

    for (let attempt = 0; attempt < 3; attempt++) {
      const num = orderNumber();
      const oid = '(SELECT id FROM orders WHERE order_number = ?)';
      try {
        await db.batch([
          [`INSERT INTO orders (order_number, customer_name, phone, address, region, payment_method, payment_status, subtotal, shipping_fee, total, customer_note)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [num, customer.name, customer.phone, customer.address, customer.region, paymentMethod, paymentStatus, subtotal, shippingFee, total, customer.note]],
          ...lines.map((l) => [
            `INSERT INTO order_items (order_id, product_id, product_name, image, size, color, unit_price, quantity) VALUES (${oid}, ?, ?, ?, ?, ?, ?, ?)`,
            [num, l.p.id, l.p.name, l.p.images[0] || '', l.size, l.color, l.unit, l.quantity]]),
          [`INSERT INTO order_events (order_id, status, note) VALUES (${oid}, 'pending', ?)`,
            [num, paymentMethod === 'esewa' ? 'Order received. Waiting for eSewa payment to be verified.' : 'Order received.']],
        ]);
        return c.json({ orderNumber: num, subtotal, shippingFee, total, paymentMethod, paymentStatus }, 201);
      } catch (e) {
        if (!String(e?.message).includes('UNIQUE')) throw e; // retry only on a duplicate order number
      }
    }
    return fail(c, 500, 'Could not place the order. Please try again.');
  });

  // Order tracking needs the order number AND the phone used, so order
  // numbers alone can't be used to look at other people's orders.
  api.post('/orders/track', async (c) => {
    const db = c.get('db');
    if (!(await rateLimit(db, 'track', c.get('ip'), 20, 600))) return fail(c, 429, 'Too many lookups. Please wait a few minutes.');
    const input = TrackInput.safeParse(await readJson(c));
    if (!input.success) return fail(c, 400, 'Enter your order number and phone number.');
    // Compare the last 9 digits so '+977 98…' and '98…' both match.
    const o = await db.get('SELECT * FROM orders WHERE order_number = ? AND substr(phone, -9) = substr(?, -9)', input.data.orderNumber, input.data.phone);
    if (!o) return fail(c, 404, 'No order matches that order number and phone number.');
    const [items, events] = await Promise.all([
      db.all('SELECT product_name, size, color, unit_price, quantity, image FROM order_items WHERE order_id = ?', o.id),
      db.all('SELECT status, note, created_at FROM order_events WHERE order_id = ? AND public = 1 ORDER BY id', o.id),
    ]);
    return c.json({
      orderNumber: o.order_number, status: o.status, paymentMethod: o.payment_method, paymentStatus: o.payment_status,
      subtotal: o.subtotal, shippingFee: o.shipping_fee, total: o.total, createdAt: o.created_at,
      items: items.map((i) => ({ name: i.product_name, size: i.size, color: i.color, price: i.unit_price, quantity: i.quantity, image: i.image })),
      events: events.map((e) => ({ status: e.status, note: e.note, at: e.created_at })),
    });
  });

  api.post('/contact', async (c) => {
    const db = c.get('db');
    if (!(await rateLimit(db, 'contact', c.get('ip'), 5, 3600))) return fail(c, 429, 'Too many messages. Please try again later.');
    const input = ContactInput.safeParse(await readJson(c));
    if (!input.success) return fail(c, 400, input.error.issues[0]?.message || 'Please check the form.');
    if (input.data.website) return c.json({ ok: true });
    const { name, email, message } = input.data;
    await db.run('INSERT INTO messages (name, email, message) VALUES (?, ?, ?)', name, email, message);
    return c.json({ ok: true }, 201);
  });

  return api;
}

// Uploaded images (R2 on Cloudflare, a folder on a VPS/cPanel).
export function mediaRoute() {
  const r = new Hono();
  r.get('/*', async (c) => {
    const key = c.req.path.replace(/^\/media\//, '');
    if (!/^[a-z0-9/_-]+\.(jpg|png|webp|avif)$/.test(key)) return c.notFound();
    const obj = await c.get('storage').get(key);
    if (!obj) return c.notFound();
    return new Response(obj.body, {
      headers: {
        'Content-Type': obj.contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  });
  return r;
}
