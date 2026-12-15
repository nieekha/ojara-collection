import { Link } from 'react-router-dom';
import { useCatalog } from '../context/CatalogContext';

export default function Footer() {
  const { STORE_INFO } = useCatalog();
  return (
    <footer className="bg-black text-white pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link to="/" className="inline-block">
              <img loading="lazy" decoding="async"
                src="/ojara-logo-white.png"
                alt="OJARA COLLECTION"
                className="h-8 w-auto mb-2"
              />
            </Link>
            <p className="text-gray-400 text-sm leading-relaxed">
              {STORE_INFO.tagline}
              <br />
              Est. {STORE_INFO.est}.
            </p>
            <div className="flex gap-4 pt-2">
              <a
                href={STORE_INFO.social.instagram}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  viewBox="0 0 24 24"
                >
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
              <a
                href={STORE_INFO.social.facebook}
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
              </a>
              <a
                href={STORE_INFO.social.tiktok}
                target="_blank"
                rel="noreferrer"
                aria-label="TikTok"
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.75a4.85 4.85 0 0 1-1.01-.06z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Shop Column */}
          <div>
            <h4 className="font-medium text-sm uppercase tracking-wider mb-4 text-gray-200">
              Shop
            </h4>
            <ul className="space-y-3 text-sm text-gray-400">
              <li>
                <Link to="/shop" className="hover:text-white transition-colors">
                  Shop All
                </Link>
              </li>
              <li>
                <Link to="/shop?sort=best-selling" className="hover:text-white transition-colors">
                  Most Adored
                </Link>
              </li>
              <li>
                <Link to="/shop?sort=newest" className="hover:text-white transition-colors">
                  Just Landed
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?collection=office-essentials"
                  className="hover:text-white transition-colors"
                >
                  Office Essentials
                </Link>
              </li>
              <li>
                <Link to="/shop?onSale=true" className="hover:text-white transition-colors">
                  Sale
                </Link>
              </li>
            </ul>
          </div>

          {/* Info Column */}
          <div>
            <h4 className="font-medium text-sm uppercase tracking-wider mb-4 text-gray-200">
              Info
            </h4>
            <ul className="space-y-3 text-sm text-gray-400">
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link to="/track" className="hover:text-white transition-colors">
                  Track Your Orders
                </Link>
              </li>
              <li>
                <Link to="/policies/privacy-policy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/policies/shipping-policy" className="hover:text-white transition-colors">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link
                  to="/policies/exchange-refund-policy"
                  className="hover:text-white transition-colors"
                >
                  Exchange & Refund
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-white transition-colors">
                  FAQs
                </Link>
              </li>
            </ul>
          </div>

          {/* Store Info Column */}
          <div>
            <h4 className="font-medium text-sm uppercase tracking-wider mb-4 text-gray-200">
              Visit Us
            </h4>
            <ul className="space-y-3 text-sm text-gray-400">
              <li>{STORE_INFO.address}</li>
              <li>
                <a href={`tel:${STORE_INFO.phone}`} className="hover:text-white transition-colors">
                  {STORE_INFO.phone}
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${STORE_INFO.email}`}
                  className="hover:text-white transition-colors"
                >
                  {STORE_INFO.email}
                </a>
              </li>
              <li className="pt-2 text-xs text-gray-500">
                Sun – Fri: 10:00 AM – 7:00 PM
                <br />
                Saturday: 11:00 AM – 6:00 PM
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
          <p>© {new Date().getFullYear()} {STORE_INFO.name}. All rights reserved.</p>
          <p>Made in Nepal · Delivered across Nepal</p>
        </div>
      </div>
    </footer>
  );
}
