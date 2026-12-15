import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ChevronLeft, Check } from 'lucide-react';
import { getDiscountedPrice } from '../data/catalog';
import { useCatalog } from '../context/CatalogContext';
import { useCart } from '../context/CartContext';
import ProductCard from '../components/ProductCard';
import NotFoundPage from './NotFoundPage';
import { srcSet, SIZES } from '../lib/img';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { PRODUCTS, settled } = useCatalog();
  const product = PRODUCTS.find((p) => p.slug === slug);
  // A product that isn't in the copy we have yet may still be in the live catalog.
  if (!product) return settled ? <NotFoundPage what="product" /> : <main className="min-h-[70vh]" aria-busy="true" />;
  // key: start fresh (first photo, first size) when moving from one product to another
  return <ProductDetail key={product.id} product={product} />;
}

function ProductDetail({ product }) {
  const { PRODUCTS, STORE_INFO } = useCatalog();
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState(product.sizes?.[0] || 'M');
  const [selectedColor, setSelectedColor] = useState(product.colors?.[0] || 'Default');
  const [added, setAdded] = useState(false);
  const { addItem } = useCart();

  const finalPrice = getDiscountedPrice(product);
  const related = PRODUCTS.filter(
    (p) => p.id !== product.id && p.category === product.category
  ).slice(0, 4);

  const handleAdd = () => {
    if (!product.inStock) return;
    addItem(product, selectedSize, selectedColor, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <main
      className="pb-20"
      style={{ paddingTop: 'calc(var(--header-height) + 1.5rem)' }}
    >
      <div className="max-w-[1512px] mx-auto px-4 sm:px-6 lg:px-[102px]">
        <Link
          to="/shop"
          className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-gray-500 hover:text-black mb-8"
        >
          <ChevronLeft size={14} /> Back to Shop
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16">
          {/* Images */}
          <div className="space-y-4">
            <div className="aspect-[3/4] bg-gray-100 overflow-hidden rounded-sm">
              <img
                fetchpriority="high"
                decoding="async"
                src={product.images?.[selectedImage] || product.images?.[0]}
                srcSet={srcSet(product.images?.[selectedImage] || product.images?.[0])}
                sizes={SIZES.half}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </div>
            {product.images?.length > 1 && (
              <div className="flex gap-3">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImage(idx)}
                    className={`w-20 aspect-[3/4] bg-gray-100 overflow-hidden border-2 ${
                      selectedImage === idx ? 'border-black' : 'border-transparent'
                    }`}
                  >
                    <img loading="lazy" decoding="async" src={img} srcSet={srcSet(img)} sizes={SIZES.thumb} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex flex-col justify-center space-y-6">
            <div>
              <p className="text-xs uppercase tracking-widest text-gray-400 mb-2">
                {product.category}
              </p>
              <h1 className="font-display text-3xl md:text-4xl font-bold uppercase tracking-tight text-black">
                {product.name}
              </h1>
              <div className="flex items-center gap-3 mt-4">
                <span className="text-2xl font-bold text-black">
                  NPR {finalPrice.toLocaleString()}
                </span>
                {product.discount_percent > 0 && (
                  <>
                    <span className="text-base text-gray-400 line-through">
                      NPR {product.base_price.toLocaleString()}
                    </span>
                    <span className="bg-[#550000] text-white text-xs font-bold px-2 py-0.5 rounded-sm">
                      -{product.discount_percent}%
                    </span>
                  </>
                )}
              </div>
            </div>

            <p className="text-gray-600 leading-relaxed text-sm md:text-base">
              {product.description}
            </p>

            {/* Color */}
            {product.colors?.length > 0 && (
              <div>
                <p className="text-xs uppercase tracking-widest text-gray-500 mb-2.5">
                  Color: <span className="text-black font-medium">{selectedColor}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((c) => (
                    <button
                      key={c}
                      onClick={() => setSelectedColor(c)}
                      className={`px-4 py-2 text-xs uppercase tracking-wider border transition-colors ${
                        selectedColor === c
                          ? 'border-black bg-black text-white'
                          : 'border-gray-300 text-gray-700 hover:border-black'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Size */}
            {product.sizes?.length > 0 && (
              <div>
                <p className="text-xs uppercase tracking-widest text-gray-500 mb-2.5">
                  Size: <span className="text-black font-medium">{selectedSize}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((s) => (
                    <button
                      key={s}
                      onClick={() => setSelectedSize(s)}
                      className={`min-w-[48px] px-4 py-2 text-xs uppercase tracking-wider border transition-colors ${
                        selectedSize === s
                          ? 'border-black bg-black text-white'
                          : 'border-gray-300 text-gray-700 hover:border-black'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={handleAdd}
              disabled={!product.inStock}
              className="w-full bg-black text-white py-4 text-sm uppercase tracking-widest font-medium hover:opacity-90 transition-opacity disabled:opacity-40 flex items-center justify-center gap-2"
            >
              {!product.inStock ? (
                'Out of Stock'
              ) : added ? (
                <>
                  <Check size={16} /> Added to Bag
                </>
              ) : (
                'Add to Cart →'
              )}
            </button>

            <div className="border-t border-gray-200 pt-5 text-xs text-gray-500 space-y-1.5">
              <p>• Kathmandu Valley Delivery: NPR {STORE_INFO.shipping.valley}{STORE_INFO.shipping.freeValleyAbove != null && ` (Free above NPR ${STORE_INFO.shipping.freeValleyAbove.toLocaleString()})`}</p>
              <p>• Outside Valley Delivery: NPR {STORE_INFO.shipping.outsideValley} across Nepal</p>
              <p>• 7-Day Easy Size Exchange</p>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <div className="mt-20 pt-14 border-t border-gray-200">
            <h2 className="font-display text-2xl md:text-3xl font-semibold uppercase tracking-tight mb-8">
              You May Also Like
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
