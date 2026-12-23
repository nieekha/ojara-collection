# Ojara Collection

> *"Every piece selected to reflect you"* · Est. 2026

Official storefront web application for **Ojara Collection** (`@ojaracollection`), built with **React**, **Vite**, and **Tailwind CSS**.

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Start local development server
npm run dev

# 3. Build for production
npm run build
```

## Project Structure

- `src/data/catalog.js` — Store info, hero carousel slides, collections (`Office Essentials`, `Step Into Style`), Instagram showcase, and product catalog
- `src/components/` — `Header`, `Footer`, `ProductCard`, `ProductCarousel`, and slide-over `CartDrawer`
- `src/pages/` — `HomePage`, `ShopPage` (sticky sidebar filters, search, sort), `ProductDetailPage`, and `InfoPages`
- `public/products/` — Product photography
- `public/` — Brand logos (`ojara-logo-dark.png`, `ojara-logo-white.png`, `ojara-favicon.png`)

## Backend & admin panel

Orders, products, homepage content and store settings live in a database and are
managed at **`/admin`**. The same backend runs on Cloudflare (D1 + R2) and on a
VPS or cPanel (SQLite file + local folder). See **[BACKEND.md](BACKEND.md)** for
setup, deploying, moving hosts and security notes.

```bash
npm run build && npm start   # full site + API locally on http://localhost:8787
```
