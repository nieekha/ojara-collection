import { createContext, useContext, useEffect, useState } from 'react';
import * as bundled from '../data/catalog';
import { api } from '../lib/api';

// The storefront renders instantly from the last catalog it saw (or the
// catalog bundled with the site), then swaps in live data from the backend.
// If the backend is ever unreachable, the shop keeps working on that copy.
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

function initial() {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (cached?.products) return { ...fromApi(cached), live: false };
  } catch { /* ignore */ }
  return fallback;
}

const CatalogContext = createContext(fallback);

export function CatalogProvider({ children }) {
  const [catalog, setCatalog] = useState(initial);

  useEffect(() => {
    const ctrl = new AbortController();
    api('/catalog', { signal: ctrl.signal })
      .then((d) => {
        setCatalog(fromApi(d));
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(d)); } catch { /* storage full */ }
      })
      .catch(() => { /* keep showing the cached/bundled catalog */ });
    return () => ctrl.abort();
  }, []);

  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>;
}

export const useCatalog = () => useContext(CatalogContext);
