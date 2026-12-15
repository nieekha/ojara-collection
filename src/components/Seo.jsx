import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useCatalog } from '../context/CatalogContext';
import { pageMeta } from '../../shared/seo.js';

// Keeps the tab title, description, canonical link and robots tag right as
// shoppers move between pages. The server writes the same tags into the
// first page load (shared/seo.js), which is what search engines read.
function setTag(selector, create, attr, value) {
  let el = document.head.querySelector(selector);
  if (value == null) { el?.remove(); return; }
  if (!el) { el = create(); document.head.appendChild(el); }
  el.setAttribute(attr, value);
}

export default function Seo() {
  const { pathname, search } = useLocation();
  const { STORE_INFO, PRODUCTS, HERO_SLIDES, COLLECTIONS } = useCatalog();

  useEffect(() => {
    const meta = pageMeta(pathname, search, { store: STORE_INFO, products: PRODUCTS, slides: HERO_SLIDES, collections: COLLECTIONS });
    document.title = meta.title;
    const make = (tag, attrs) => () => Object.assign(document.createElement(tag), attrs);
    setTag('meta[name="description"]', make('meta', { name: 'description' }), 'content', meta.description);
    setTag('meta[name="robots"]', make('meta', { name: 'robots' }), 'content', meta.robots ?? null);
    setTag('link[rel="canonical"]', make('link', { rel: 'canonical' }), 'href', meta.status === 200 ? window.location.origin + meta.path : null);
  }, [pathname, search, STORE_INFO, PRODUCTS, HERO_SLIDES, COLLECTIONS]);

  return null;
}
