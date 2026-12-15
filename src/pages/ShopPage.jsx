import { useMemo, useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { getDiscountedPrice } from '../data/catalog';
import { useCatalog } from '../context/CatalogContext';

const COLLECTION_OPTIONS = [
  { label: 'Office Essentials', value: 'office-essentials' },
  { label: 'Step Into Style', value: 'step-into-style' },
];

const CATEGORY_OPTIONS = [
  { label: 'Formal Pants & Trousers', value: 'formal-pants' },
  { label: 'Winter & Pea Coats', value: 'coats' },
  { label: 'Inside Fleece Jeans', value: 'jeans' },
  { label: 'Tops & Shirts', value: 'tops' },
  { label: 'Heels & Slides', value: 'heels-slides' },
];

export default function ShopPage() {
  const { PRODUCTS } = useCatalog();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') || '';
  const urlCollection = searchParams.get('collection') || '';
  const urlSort = searchParams.get('sort') || 'newest';
  const urlOnSale = searchParams.get('onSale') === 'true';

  const [searchText, setSearchText] = useState(urlQuery);
  const [selectedCollections, setSelectedCollections] = useState(
    urlCollection ? [urlCollection] : []
  );
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [minInput, setMinInput] = useState('');
  const [maxInput, setMaxInput] = useState('');
  const [appliedMin, setAppliedMin] = useState(null);
  const [appliedMax, setAppliedMax] = useState(null);
  const [onlyDiscounted, setOnlyDiscounted] = useState(urlOnSale);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState(urlSort);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setSearchText(urlQuery);
  }, [urlQuery]);

  useEffect(() => {
    setSelectedCollections(urlCollection ? [urlCollection] : []);
  }, [urlCollection]);

  useEffect(() => {
    setOnlyDiscounted(urlOnSale);
  }, [urlOnSale]);

  useEffect(() => {
    if (urlSort) setSort(urlSort);
  }, [urlSort]);

  const toggleItem = (list, setList, value) => {
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  };

  const applyPriceRange = () => {
    const min = minInput.trim() === '' ? null : Number(minInput);
    const max = maxInput.trim() === '' ? null : Number(maxInput);
    setAppliedMin(Number.isFinite(min) ? min : null);
    setAppliedMax(Number.isFinite(max) ? max : null);
  };

  const clearAllFilters = () => {
    setSearchText('');
    setSelectedCollections([]);
    setSelectedCategories([]);
    setMinInput('');
    setMaxInput('');
    setAppliedMin(null);
    setAppliedMax(null);
    setOnlyDiscounted(false);
    setInStockOnly(false);
    setSort('newest');
    setSearchParams({});
  };

  const filtered = useMemo(() => {
    let list = [...PRODUCTS];

    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }

    if (selectedCollections.length > 0) {
      list = list.filter((p) => selectedCollections.includes(p.collection));
    }

    if (selectedCategories.length > 0) {
      list = list.filter((p) => selectedCategories.includes(p.category));
    }

    if (appliedMin !== null) {
      list = list.filter((p) => getDiscountedPrice(p) >= appliedMin);
    }
    if (appliedMax !== null) {
      list = list.filter((p) => getDiscountedPrice(p) <= appliedMax);
    }

    if (onlyDiscounted) {
      list = list.filter((p) => p.discount_percent > 0);
    }

    if (inStockOnly) {
      list = list.filter((p) => p.inStock);
    }

    if (sort === 'price-asc') {
      list.sort((a, b) => getDiscountedPrice(a) - getDiscountedPrice(b));
    } else if (sort === 'price-desc') {
      list.sort((a, b) => getDiscountedPrice(b) - getDiscountedPrice(a));
    } else if (sort === 'best-selling') {
      list.sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller));
    } else if (sort === 'newest') {
      list.sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival));
    }

    return list;
  }, [
    PRODUCTS,
    searchText,
    selectedCollections,
    selectedCategories,
    appliedMin,
    appliedMax,
    onlyDiscounted,
    inStockOnly,
    sort,
  ]);

  const hasActiveFilters =
    searchText.trim() ||
    selectedCollections.length > 0 ||
    selectedCategories.length > 0 ||
    appliedMin !== null ||
    appliedMax !== null ||
    onlyDiscounted ||
    inStockOnly;

  const FilterSidebarContent = (
    <div className="space-y-6">
      {/* Collection */}
      <div className="pb-6 border-b border-gray-200">
        <h3 className="text-sm font-semibold text-black mb-3">Collection</h3>
        <div className="space-y-2.5">
          {COLLECTION_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className="flex items-center gap-2.5 text-sm text-gray-700 cursor-pointer hover:text-black"
            >
              <input
                type="checkbox"
                checked={selectedCollections.includes(opt.value)}
                onChange={() =>
                  toggleItem(selectedCollections, setSelectedCollections, opt.value)
                }
                className="w-4 h-4 rounded border-gray-300 accent-black cursor-pointer"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Category */}
      <div className="pb-6 border-b border-gray-200">
        <h3 className="text-sm font-semibold text-black mb-3">Category</h3>
        <div className="space-y-2.5">
          {CATEGORY_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className="flex items-center gap-2.5 text-sm text-gray-700 cursor-pointer hover:text-black"
            >
              <input
                type="checkbox"
                checked={selectedCategories.includes(opt.value)}
                onChange={() =>
                  toggleItem(selectedCategories, setSelectedCategories, opt.value)
                }
                className="w-4 h-4 rounded border-gray-300 accent-black cursor-pointer"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="pb-6 border-b border-gray-200">
        <h3 className="text-sm font-semibold text-black mb-3">Price Range</h3>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min="0"
            value={minInput}
            onChange={(e) => setMinInput(e.target.value)}
            onBlur={applyPriceRange}
            onKeyDown={(e) => e.key === 'Enter' && applyPriceRange()}
            placeholder="Min"
            className="w-full border border-gray-200 rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-black"
          />
          <span className="text-gray-400">-</span>
          <input
            type="number"
            min="0"
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            onBlur={applyPriceRange}
            onKeyDown={(e) => e.key === 'Enter' && applyPriceRange()}
            placeholder="Max"
            className="w-full border border-gray-200 rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-black"
          />
        </div>
        <p className="text-[11px] text-gray-400 mt-2">
          Press Enter or click away to apply
        </p>
      </div>

      {/* Availability */}
      <div className="pb-2">
        <h3 className="text-sm font-semibold text-black mb-3">Availability</h3>
        <div className="space-y-2.5">
          <label className="flex items-center gap-2.5 text-sm text-gray-700 cursor-pointer hover:text-black">
            <input
              type="checkbox"
              checked={onlyDiscounted}
              onChange={(e) => setOnlyDiscounted(e.target.checked)}
              className="w-4 h-4 rounded border-gray-300 accent-black cursor-pointer"
            />
            <span>Show Discounted</span>
          </label>
          <label className="flex items-center gap-2.5 text-sm text-gray-700 cursor-pointer hover:text-black">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="w-4 h-4 rounded border-gray-300 accent-black cursor-pointer"
            />
            <span>In Stock Only</span>
          </label>
        </div>
      </div>

      {hasActiveFilters && (
        <button
          onClick={clearAllFilters}
          className="w-full border border-black py-2 text-xs uppercase tracking-wider font-medium hover:bg-black hover:text-white transition-colors"
        >
          Clear All Filters
        </button>
      )}
    </div>
  );

  return (
    <main
      className="pb-20 min-h-[75vh]"
      style={{ paddingTop: 'calc(var(--header-height) + 1.5rem)' }}
    >
      <div className="max-w-[1512px] mx-auto px-4 sm:px-6 lg:px-[102px]">
        {/* Top Header Row: Title + Search + Sort */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="flex items-center justify-between">
            <h1 className="font-display text-3xl md:text-4xl font-bold text-black">
              {selectedCollections.length === 1 &&
              selectedCollections[0] === 'office-essentials'
                ? 'Office Essentials'
                : sort === 'best-selling' && !hasActiveFilters
                ? 'Most Adored'
                : 'Shop'}
            </h1>
            <button
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 border border-gray-300 px-3.5 py-2 text-xs uppercase tracking-wider"
            >
              <SlidersHorizontal size={14} /> Filters
            </button>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search products..."
                className="w-full border border-gray-200 rounded-sm pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-black"
              />
            </div>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="border border-black rounded-sm px-3 py-2 text-sm bg-white focus:outline-none cursor-pointer"
            >
              <option value="newest">Just Landed</option>
              <option value="best-selling">Most Adored</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Two-Column Sidebar + Product Grid */}
        <div className="flex items-start gap-8">
          {/* Desktop Sticky Sidebar */}
          <aside
            className="hidden lg:block w-56 shrink-0 sticky overflow-y-auto pr-2"
            style={{
              top: 'calc(var(--header-height) + 1.5rem)',
              maxHeight: 'calc(100vh - var(--header-height) - 2.5rem)',
            }}
          >
            {FilterSidebarContent}
          </aside>

          {/* Product Grid */}
          <div className="flex-1 min-w-0">
            {filtered.length === 0 ? (
              <div className="text-center py-20 border border-gray-100 rounded-sm space-y-4">
                <p className="text-gray-500 text-sm">
                  No products matched your selected filters.
                </p>
                <button
                  onClick={clearAllFilters}
                  className="inline-block border border-black px-6 py-2.5 text-xs uppercase tracking-widest hover:bg-black hover:text-white transition-colors"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                {filtered.map((product) => (
                  <ProductCard key={product.id} product={product} compact />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-white h-full p-6 overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-gray-200">
              <span className="font-display text-lg font-bold">Filters</span>
              <button
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1 text-gray-500 hover:text-black"
                aria-label="Close filters"
              >
                <X size={20} />
              </button>
            </div>
            {FilterSidebarContent}
          </div>
        </div>
      )}
    </main>
  );
}
