import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Search, X, ShoppingBag, Menu } from 'lucide-react';
import { useCart } from '../context/CartContext';

const NAV_LINKS = [
  { name: 'Shop', href: '/shop' },
  { name: 'Most Adored', href: '/shop?sort=best-selling' },
  { name: 'Just Landed', href: '/shop?sort=newest' },
  { name: 'Office Essentials', href: '/shop?collection=office-essentials' },
];

export default function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef(null);
  const headerContentRef = useRef(null);
  const headerRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { totalItems, setIsCartOpen } = useCart();

  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setSearchQuery('');
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const updateHeight = () => {
      const bottom = el.getBoundingClientRect().bottom;
      document.documentElement.style.setProperty('--header-height', `${Math.ceil(bottom)}px`);
    };
    updateHeight();
    const ro = new ResizeObserver(updateHeight);
    ro.observe(el);
    window.addEventListener('resize', updateHeight);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateHeight);
    };
  }, [isScrolled]);

  useEffect(() => {
    if (!searchOpen) return;
    const handleClickOutside = (e) => {
      if (headerContentRef.current && !headerContentRef.current.contains(e.target)) {
        setSearchOpen(false);
        setSearchQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [searchOpen]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/shop?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
      setSearchOpen(false);
    }
  };

  const openSearch = () => {
    setSearchOpen(true);
    setTimeout(() => searchInputRef.current?.focus(), 50);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQuery('');
  };

  return (
    <>
      {/* Main Fixed Header */}
      <header
        ref={headerRef}
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          isScrolled
            ? 'bg-white/90 backdrop-blur-md border-b border-gray-200 py-6 2xl:py-4'
            : 'bg-white py-[52px] 2xl:py-8'
        }`}
      >
        <div className="max-w-[1512px] mx-auto px-4 sm:px-6 lg:px-[102px]">
          <div ref={headerContentRef} className="flex items-center justify-between">
            <button
              className={`lg:hidden p-2 text-black ${searchOpen ? 'hidden' : ''}`}
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={24} />
            </button>

            <Link
              to="/"
              className={`items-center ${searchOpen ? 'hidden lg:flex' : 'flex'}`}
            >
              <img
                src="/ojara-logo-dark.png"
                width={640}
                height={160}
                alt="OJARA COLLECTION"
                className="h-9 sm:h-11 w-auto object-contain"
              />
            </Link>

            <nav className="hidden lg:flex items-center gap-10">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className="group relative inline-block text-sm font-medium text-gray-800 hover:text-black transition-all duration-300 uppercase tracking-wide hover:-translate-x-1"
                >
                  {item.name}
                  <span className="absolute left-0 -bottom-1 h-px w-0 bg-black transition-all duration-300 group-hover:w-full" />
                </Link>
              ))}
            </nav>

            <div className={`flex items-center gap-[22px] ${searchOpen ? 'flex-1 lg:flex-none' : ''}`}>
              <div className={`flex items-center ${searchOpen ? 'flex-1 lg:flex-none' : ''}`}>
                {searchOpen ? (
                  <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full">
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search products..."
                      className="flex-1 lg:flex-none lg:w-48 px-3 py-1.5 border border-gray-200 rounded-sm text-sm focus:outline-none focus:ring-1 focus:ring-black transition-all"
                      onKeyDown={(e) => e.key === 'Escape' && closeSearch()}
                    />
                    <button
                      type="submit"
                      className="p-2 text-black hover:text-gray-600 transition-colors shrink-0"
                      aria-label="Submit search"
                    >
                      <Search size={20} />
                    </button>
                    <button
                      type="button"
                      onClick={closeSearch}
                      className="p-1 text-gray-400 hover:text-black shrink-0"
                      aria-label="Close search"
                    >
                      <X size={20} />
                    </button>
                  </form>
                ) : (
                  <button
                    onClick={openSearch}
                    className="p-2 text-black hover:text-gray-600 transition-colors"
                    aria-label="Search"
                  >
                    <Search size={22} />
                  </button>
                )}
              </div>

              <button
                onClick={() => setIsCartOpen(true)}
                className="relative p-2 text-black hover:text-gray-600 transition-colors"
                aria-label="Open cart"
              >
                <ShoppingBag size={22} />
                {totalItems > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-black text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {totalItems}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full bg-white p-6 flex flex-col shadow-xl">
            <div className="flex items-center justify-between pb-6 border-b border-gray-100">
              <img src="/ojara-logo-dark.png" alt="OJARA COLLECTION" className="h-8 w-auto" />
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-gray-500 hover:text-black"
                aria-label="Close menu"
              >
                <X size={22} />
              </button>
            </div>

            <nav className="flex flex-col gap-5 py-8">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className="text-base font-medium uppercase tracking-wide text-gray-800 hover:text-black transition-colors"
                >
                  {item.name}
                </Link>
              ))}
            </nav>

            <div className="mt-auto pt-6 border-t border-gray-100 space-y-3 text-sm text-gray-500">
              <Link to="/track" className="block hover:text-black">
                Track Your Orders
              </Link>
              <Link to="/contact" className="block hover:text-black">
                Contact Us
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
