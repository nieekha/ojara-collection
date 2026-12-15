import { createContext, useContext, useEffect, useState } from 'react';
import * as bundled from '../data/catalog';
import { api } from '../lib/api';

// The server writes the live catalog into each page (<script id="catalog-data">),
// so the shop renders correct data at once with no extra request. Without it
// (local `npm run dev`), the shop starts from the last catalog it saw (or the
// one bundled with the site) and swaps in live data from the backend. If the
// backend is ever unreachable, the shop keeps working on that copy.
const CACHE_KEY = 'ojara_catalog_v1';

const fallback = {
  STORE_INFO: bundled.STORE_INFO,
  PRODUCTS: bundled.PRODUCTS,
  HERO_SLIDES: bundled.HERO_SLIDES,
  MID_BANNER: bundled.MID_BANNER,
  HOME_COLLAGE: bundled.HOME_COLLAGE,
  COLLECTIONS: bundled.COLLECTIONS,
  INSTAGRAM_POSTS: bundled.INSTAGRAM_POSTS,
  ESEWA: null,
  live: false,
};

function fromApi(d) {
  const tiles = [...d.tiles, ...bundled.HOME_COLLAGE].slice(0, 4); // the collage always needs 4
  return {
    STORE_INFO: { ...bundled.STORE_INFO, ...d.store, social: { ...bundled.STORE_INFO.social, ...d.store?.social }, shipping: { ...bundled.STORE_INFO.shipping, ...d.store?.shipping } },
    PRODUCTS: d.products,
    HERO_SLIDES: d.slides.length ? d.slides : bundled.HERO_SLIDES,
    MID_BANNER: d.midBanner || bundled.MID_BANNER,
    HOME_COLLAGE: tiles,
    COLLECTIONS: d.collections,
    INSTAGRAM_POSTS: d.instagram,
    ESEWA: d.esewa || null,
    live: true,
  };
}

function embedded() {
  try {
    const el = document.getElementById('catalog-data');
    const d = el && JSON.parse(el.textContent);
    if (d?.products) return d;
  } catch { /* ignore */ }
  return null;
}

function initial() {
  const live = embedded();
  if (live) return { ...fromApi(live), settled: true };
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (cached?.products) return { ...fromApi(cached), live: false, settled: false };
  } catch { /* ignore */ }
  return { ...fallback, settled: false };
}

const CatalogContext = createContext(fallback);

export function CatalogProvider({ children }) {
  const [catalog, setCatalog] = useState(initial);

  useEffect(() => {
    const live = embedded();
    if (live) {
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(live)); } catch { /* storage full */ }
      return undefined;
    }
    const ctrl = new AbortController();
    api('/catalog', { signal: ctrl.signal })
      .then((d) => {
        setCatalog({ ...fromApi(d), settled: true });
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(d)); } catch { /* storage full */ }
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setCatalog((c) => ({ ...c, settled: true })); // keep the cached/bundled catalog
      });
    return () => ctrl.abort();
  }, []);

  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>;
}

export const useCatalog = () => useContext(CatalogContext);
