// What each page tells search engines and social apps: title, description,
// preview image and structured data. Shared by the server (which writes it
// into the HTML, so Google, Facebook and WhatsApp see it without running
// JavaScript) and the browser (which keeps the tab title right as you browse).
//
// `catalog` is the /api/catalog shape: { store, products, slides, collections }.

import { srcSet, SIZES } from './img.js';

export const SITE_NAME = 'OJARA COLLECTION';
const TAGLINE = 'Timeless Formal & Old-Money Tailoring';

const clip = (s = '', n = 158) => {
  const t = String(s).replace(/\s+/g, ' ').trim();
  return t.length <= n ? t : `${t.slice(0, n - 1).replace(/\s+\S*$/, '')}…`;
};
export const priceOf = (p) => (p.discount_percent ? Math.round(p.base_price * (1 - p.discount_percent / 100)) : p.base_price);
const npr = (n) => `NPR ${Number(n).toLocaleString('en-US')}`;

const POLICIES = {
  '/faq': ['Frequently Asked Questions', 'Delivery times, payment by cash on delivery or eSewa, and size exchanges at Ojara Collection.'],
  '/policies/privacy-policy': ['Privacy Policy', 'How Ojara Collection uses the details you share at checkout to deliver your order across Nepal.'],
  '/policies/shipping-policy': ['Shipping Policy', 'Orders ship from Imadol, Kathmandu within 24 hours: 1–2 days inside the Valley, 3–5 days across Nepal.'],
  '/policies/exchange-refund-policy': ['Exchange & Refund Policy', 'Unworn items with tags can be exchanged within 7 days of delivery. How to arrange an exchange with Ojara Collection.'],
};

/**
 * @returns {{ status: number, title: string, description: string, path: string, image?: string,
 *   type: string, robots?: string, jsonLd: object[], preload?: string, product?: object }}
 */
export function pageMeta(pathname, search, catalog) {
  const store = catalog.store || {};
  const name = store.name || SITE_NAME;
  const city = 'Kathmandu, Nepal';
  const params = new URLSearchParams(search || '');
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
  const firstSlide = catalog.slides?.[0]?.image;
  const base = { status: 200, type: 'website', path, jsonLd: [], image: firstSlide };

  if (path === '/') {
    return {
      ...base,
      title: `${name} — ${TAGLINE}`,
      description: clip(`${store.tagline ? `${store.tagline}. ` : ''}Shop formal wear, winter coats, tailored trousers and inside-fleece jeans from ${name}, ${city}. Delivery across Nepal with cash on delivery or eSewa.`),
      preload: firstSlide,
      preloadSizes: SIZES.full,
      jsonLd: [storeLd(catalog), {
        '@context': 'https://schema.org', '@type': 'WebSite', name, url: '/',
        potentialAction: { '@type': 'SearchAction', target: '/shop?q={search_term_string}', 'query-input': 'required name=search_term_string' },
      }],
    };
  }

  if (path === '/shop') {
    const col = catalog.collections?.find((c) => c.id === params.get('collection'));
    const searching = params.has('q');
    return {
      ...base,
      path: col ? `/shop?collection=${col.id}` : '/shop',
      title: searching ? `Search results | ${name}` : col ? `${col.name} | ${name}` : `Shop All Pieces | ${name}`,
      description: clip(col?.description || `Browse every piece at ${name}: formal pants, coats, jeans and tops for men and women. Delivery across Nepal, cash on delivery or eSewa.`),
      image: col?.image || firstSlide,
      robots: searching ? 'noindex, follow' : undefined,
    };
  }

  const m = path.match(/^\/products\/([^/]+)$/);
  if (m) {
    const p = catalog.products?.find((x) => x.slug === decodeURIComponent(m[1]));
    if (!p) return notFound(base, name);
    const price = priceOf(p);
    return {
      ...base,
      type: 'product',
      title: `${p.name} | ${name}`,
      description: clip(p.description ? `${p.description} ${npr(price)}.` : `${p.name} — ${npr(price)} at ${name}, ${city}. Delivery across Nepal with cash on delivery or eSewa.`),
      image: p.images?.[0],
      preload: p.images?.[0],
      preloadSizes: SIZES.half,
      product: p,
      jsonLd: [
        {
          '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: p.id,
          image: p.images || [], description: clip(p.description || p.name, 500),
          category: p.category || undefined, brand: { '@type': 'Brand', name },
          offers: {
            '@type': 'Offer', url: path, priceCurrency: 'NPR', price,
            availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            itemCondition: 'https://schema.org/NewCondition',
            seller: { '@type': 'Organization', name },
          },
        },
        {
          '@context': 'https://schema.org', '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
            { '@type': 'ListItem', position: 2, name: 'Shop', item: '/shop' },
            { '@type': 'ListItem', position: 3, name: p.name, item: path },
          ],
        },
      ],
    };
  }

  if (path === '/contact') {
    return {
      ...base,
      title: `Contact Us | ${name}`,
      description: clip(`Visit ${name} at ${store.address || city}${store.phone ? `, call ${store.phone}` : ''}${store.hours ? `. Open ${store.hours}` : ''}. Questions about sizes, delivery or orders? Send us a message.`),
      jsonLd: [storeLd(catalog)],
    };
  }
  if (path === '/track') {
    return { ...base, title: `Track Your Order | ${name}`, description: `Check the status of your ${name} order with your order number and phone number.`, robots: 'noindex, follow' };
  }
  if (POLICIES[path]) {
    const [t, d] = POLICIES[path];
    return { ...base, title: `${t} | ${name}`, description: d };
  }
  return notFound(base, name);
}

function notFound(base, name) {
  return { ...base, status: 404, path: base.path, title: `Page not found | ${name}`, description: 'This page does not exist. Browse the full collection instead.', robots: 'noindex, follow', jsonLd: [], preload: undefined };
}

function storeLd(catalog) {
  const s = catalog.store || {};
  const sameAs = Object.values(s.social || {}).filter((u) => /^https:\/\//.test(u));
  return {
    '@context': 'https://schema.org', '@type': 'ClothingStore', name: s.name || SITE_NAME, url: '/', logo: '/ojara-logo-dark.png',
    image: catalog.slides?.[0]?.image, telephone: s.phone || undefined, email: s.email || undefined,
    address: s.address ? { '@type': 'PostalAddress', streetAddress: s.address.split(',')[0], addressLocality: 'Kathmandu', addressCountry: 'NP' } : undefined,
    currenciesAccepted: 'NPR', paymentAccepted: 'Cash, eSewa',
    sameAs: sameAs.length ? sameAs : undefined,
  };
}

// ---------- server side: write the tags into index.html ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const abs = (origin, u) => (!u ? '' : /^https?:\/\//.test(u) ? u : `${origin}${u.startsWith('/') ? '' : '/'}${u}`);
// Turn the site-relative URLs inside structured data into full ones.
const absolutize = (origin, v, key = '') => {
  if (typeof v === 'string') return /^(url|item|image|logo|target)$/.test(key) && v.startsWith('/') ? origin + v : v;
  if (Array.isArray(v)) return v.map((x) => absolutize(origin, x, key));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, absolutize(origin, x, k)]));
  return v;
};
// JSON inside <script>: escape anything that could close the tag.
export const jsonForHtml = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

export function renderHead(meta, origin, catalogJson) {
  const url = abs(origin, meta.path);
  const image = abs(origin, meta.image);
  const name = SITE_NAME;
  const tags = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    meta.robots ? `<meta name="robots" content="${esc(meta.robots)}" />` : '',
    meta.status === 200 ? `<link rel="canonical" href="${esc(url)}" />` : '',
    `<meta property="og:site_name" content="${esc(name)}" />`,
    `<meta property="og:type" content="${meta.type === 'product' ? 'product' : 'website'}" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:locale" content="en_US" />`,
    image ? `<meta property="og:image" content="${esc(image)}" />` : '',
    image ? `<meta property="og:image:alt" content="${esc(meta.product?.name || meta.title)}" />` : '',
    meta.product ? `<meta property="product:price:amount" content="${priceOf(meta.product)}" />` : '',
    meta.product ? '<meta property="product:price:currency" content="NPR" />' : '',
    `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}" />`,
    `<meta name="twitter:title" content="${esc(meta.title)}" />`,
    `<meta name="twitter:description" content="${esc(meta.description)}" />`,
    image ? `<meta name="twitter:image" content="${esc(image)}" />` : '',
    meta.preload ? `<link rel="preload" as="image" href="${esc(meta.preload)}"${srcSet(meta.preload) ? ` imagesrcset="${esc(srcSet(meta.preload))}" imagesizes="${esc(meta.preloadSizes || SIZES.full)}"` : ''} fetchpriority="high" />` : '',
    ...meta.jsonLd.map((ld) => `<script type="application/ld+json">${jsonForHtml(absolutize(origin, ld))}</script>`),
    catalogJson ? `<script id="catalog-data" type="application/json">${catalogJson}</script>` : '',
  ];
  return tags.filter(Boolean).join('\n    ');
}

// Replaces the default block between <!--seo--> and <!--/seo--> in index.html.
export function injectHead(html, head) {
  const start = html.indexOf('<!--seo-->');
  const end = html.indexOf('<!--/seo-->');
  if (start === -1 || end === -1) return html.replace('</head>', `${head}\n  </head>`);
  return html.slice(0, start) + head + html.slice(end + '<!--/seo-->'.length);
}
