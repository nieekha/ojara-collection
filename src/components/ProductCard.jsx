import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { getDiscountedPrice } from '../data/catalog';
import { useCart } from '../context/CartContext';
import { srcSet, SIZES } from '../lib/img';

export default function ProductCard({ product, compact = false }) {
  const navigate = useNavigate();
  const { addItem } = useCart();
  const finalPrice = getDiscountedPrice(product);
  const outOfStock = !product.inStock;
  const hasSecondImage = product.images?.length > 1;
  // The second photo only shows on mouse hover, so only download it then
  // (phones never hover, and most visitors don't hover every card).
  const [hovered, setHovered] = useState(false);
  const href = `/products/${product.slug}`;

  return (
    <div
      onClick={() => navigate(href)}
      onMouseEnter={() => setHovered(true)}
      className="group cursor-pointer select-none"
    >
      <div
        className={`group/card relative aspect-[3/4] bg-gray-100 overflow-hidden rounded-sm ${
          compact ? 'mb-3' : 'mb-4'
        }`}
      >
        <img decoding="async"
          src={product.images?.[0]}
          srcSet={srcSet(product.images?.[0])}
          sizes={SIZES.card}
          alt={product.name}
          loading="lazy"
          className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
            hasSecondImage ? 'transition-opacity duration-300 group-hover:opacity-0' : ''
          }`}
        />
        {hasSecondImage && hovered && (
          <img decoding="async"
            src={product.images[1]}
            srcSet={srcSet(product.images[1])}
            sizes={SIZES.card}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover absolute inset-0 opacity-0 group-hover:opacity-100 transition-all duration-500 group-hover:scale-105"
          />
        )}

        {outOfStock && (
          <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
            <span className="bg-black text-white text-xs font-bold px-3 py-1.5 rounded-sm">
              OUT OF STOCK
            </span>
          </div>
        )}

        {product.discount_percent > 0 && !outOfStock && (
          <span className="absolute top-3 left-3 bg-[#550000] text-white text-[10px] font-bold px-2 py-1 rounded-sm">
            -{product.discount_percent}%
          </span>
        )}

        {!outOfStock && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              addItem(product, product.sizes?.[0], product.colors?.[0], 1);
            }}
            className="absolute bottom-0 left-0 right-0 bg-black text-white text-sm md:text-base font-light py-2.5 md:py-3 flex items-center justify-center gap-2 translate-y-full group-hover/card:translate-y-0 transition-transform duration-300"
          >
            Add to Cart <span aria-hidden="true">→</span>
          </button>
        )}
      </div>

      <h3
        className={`font-light uppercase tracking-wide text-center group-hover:underline underline-offset-4 ${
          compact ? 'text-xs md:text-sm' : 'text-sm md:text-base'
        }`}
        style={{ color: '#B2B2B2' }}
      >
        {/* A real link, so search engines (and keyboard users) can reach the product page. */}
        <Link to={href} onClick={(e) => e.stopPropagation()} className="focus:outline-none focus-visible:underline">
          {product.name}
        </Link>
      </h3>

      <div
        className={`flex items-center justify-center gap-2 ${
          compact ? 'mt-1 text-sm' : 'mt-2'
        }`}
      >
        {product.discount_percent > 0 ? (
          <>
            <span className="font-bold text-black">
              NPR {finalPrice.toLocaleString()}
            </span>
            <span className="text-sm font-light text-gray-400 line-through">
              NPR {product.base_price.toLocaleString()}
            </span>
          </>
        ) : (
          <span className="font-bold text-black">
            NPR {product.base_price.toLocaleString()}
          </span>
        )}
      </div>
    </div>
  );
}
