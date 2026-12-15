# Ojara Collection backend

The site has a small backend: a database of products, orders and settings, an API
the storefront talks to, and an admin panel at **`/admin`**. The same code runs on
**Cloudflare** (today) and on a **VPS or cPanel** (if you move), with no changes.

## How it fits together

```
Browser ──► /                     static site (React, built into dist/)
        ──► /admin                admin panel (same site, loaded only on /admin)
        ──► /api/...              backend (server/)
        ──► /media/...            uploaded photos
                                   │
              ┌────────────────────┴────────────────────┐
         On Cloudflare                          On a VPS / cPanel
   server/worker.js                         server/node.js
   database: D1 (SQLite)                    database: data/ojara.db (SQLite file)
   photos:   R2 bucket                      photos:   data/media/
```

Everything else (`server/app.js`, `server/routes/`, `server/db/`) is shared.

## Where things are

| What | Where |
| --- | --- |
| Shop API: catalog, checkout, order tracking, contact form | `server/routes/public.js` |
| Admin API: sign-in, orders, products, homepage, settings, backup | `server/routes/admin.js` |
| Database tables | `server/db/migrations/0001_init.js` |
| Starting data (the catalog the site launched with) | `server/db/migrations/0002_seed.js` |
| Password hashing, tokens | `server/lib/security.js` |
| Admin panel screens | `src/admin/pages/` |
| Storefront ↔ API connection | `src/context/CatalogContext.jsx`, `src/lib/api.js` |
| Cloudflare settings | `wrangler.jsonc` |
| Security headers for pages | `public/_headers` |

## First-time admin setup

1. Deploy (push to `main`).
2. Open `https://<your-site>/admin`. It asks for a **setup token**, your name, email and a password.
3. The setup token is in the private file `ADMIN-SETUP-TOKEN.txt` that was handed over with this work. It is **not** in the repo (only a one-way hash of it is, in `wrangler.jsonc`).
4. After the first admin exists the token stops working. Add more admins under **Account & security**.

To make a new setup token (e.g. on a fresh database), run
`node -e "const t=require('crypto').randomBytes(33).toString('base64url');console.log('token:',t,'\nhash:',require('crypto').createHash('sha256').update(t).digest('hex'))"`
and put the hash in `wrangler.jsonc` → `ADMIN_SETUP_TOKEN_HASH` (or in `.env` on a VPS).

## Running it on your computer

```bash
npm install
npm run build
npm start            # whole site + API on http://localhost:8787 (SQLite in ./data)
```

While changing the storefront, run `npm run dev:api` in one terminal and `npm run dev`
in another; Vite forwards `/api` and `/media` to the API.

To test exactly what Cloudflare runs (local D1 + R2): `npm run cf:dev`.

## Deploying on Cloudflare (current setup)

Push to `main`. Cloudflare builds (`npm run build`) and deploys (`npx wrangler deploy`).
The D1 database `ojara-collection-db` and R2 bucket `ojara-collection-media` already exist
(see `wrangler.jsonc`). The app creates its tables on its first request. Other branches build
as previews with their own database and bucket (the `previews` block).

## Moving to a VPS or cPanel

Needs Node.js **22.13 or newer**.

1. In the admin panel: **Account & security → Download backup** (a `.sql` file).
2. Copy your uploaded photos out of R2 (Cloudflare dashboard → R2 → `ojara-collection-media`,
   or `npx wrangler r2 object get ojara-collection-media/<key> --remote`) into `data/media/`
   on the new server, keeping the same folder names (`products/2026-12/…`).
3. On the server:
   ```bash
   git clone <repo> && cd ojara-collection
   npm ci && npm run build
   cp .env.example .env        # then edit it
   npm start                   # starts once and creates the empty database; stop it
   npm run db:restore -- ojara-backup.sql
   npm start
   ```
   - **cPanel:** "Setup Node.js App" → Application root = this folder, startup file =
     `server/node.js`, then add the `.env` values as environment variables. Set `TRUST_PROXY=1`.
   - **VPS:** run `npm start` under systemd or pm2 behind nginx/Caddy with HTTPS, `TRUST_PROXY=1`.
4. Point the domain at the new server.

Moving back to Cloudflare is the same in reverse:
`npx wrangler d1 execute ojara-collection-db --remote --file ojara-backup.sql`.

## Changing the database

Never edit a migration that has shipped. Add `server/db/migrations/0003_<name>.js`
(plain SQLite SQL) and list it in `server/db/migrations/index.js`. It runs automatically
on the next start on every host.

## Security, in short

- Admin passwords: PBKDF2-SHA256 (100,000 rounds, per-password salt). Minimum 10 characters.
- Sessions: random 256-bit token in an `HttpOnly`, `Secure`, `SameSite=Strict` cookie; only its
  SHA-256 is stored. 12-hour sliding expiry. Changing your password signs out other devices.
- Sign-in: 5 wrong passwords per email or 20 per connection in 15 minutes → locked for 15 minutes.
- Every admin change needs a custom header and a same-site origin (blocks cross-site requests),
  and is written to the activity log.
- Checkout never trusts the browser: prices, discounts, delivery fees and totals are worked out
  on the server. Order tracking needs the order number **and** the phone number.
- Uploads: only real JPG/PNG/WebP/AVIF (checked by file content), max 8 MB, random file names.
- All database queries use bound parameters (no SQL built from user input).
- Rate limits on checkout, tracking and the contact form; hidden honeypot field for bots.
- Pages send a strict Content-Security-Policy, `X-Frame-Options: DENY`, HSTS and `nosniff`.
  `/admin` is marked `noindex`.
- Backups contain customer details: store them privately.
