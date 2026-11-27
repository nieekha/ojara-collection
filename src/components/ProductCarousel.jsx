import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from './ProductCard';

export default function ProductCarousel({ title, products, viewAllHref }) {
  const [startIndex, setStartIndex] = useState(0);
  const touchStartX = useRef(null);
  const touchDeltaX = useRef(0);

  const maxIndex = Math.max(0, products.length - 4);
  const canPrev = startIndex > 0;
  const canNext = startIndex < maxIndex;

  const handlePrev = () => setStartIndex((prev) => Math.max(0, prev - 1));
  const handleNext = () => setStartIndex((prev) => Math.min(maxIndex, prev + 1));

  const visibleProducts = products.slice(startIndex, startIndex + 4);

  return (
    <section
      className="max-w-[1512px] mx-auto px-4 sm:px-6 lg:px-[102px] py-14 md:py-[82px]"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
        touchDeltaX.current = 0;
      }}
      onTouchMove={(e) => {
        if (touchStartX.current !== null) {
          touchDeltaX.current = e.touches[0].clientX - touchStartX.current;
        }
      }}
      onTouchEnd={() => {
        if (touchStartX.current !== null) {
          if (touchDeltaX.current < -50) handleNext();
          else if (touchDeltaX.current > 50) handlePrev();
          touchStartX.current = null;
          touchDeltaX.current = 0;
        }
      }}
    >
      <div className="flex items-center justify-between mb-10 gap-4">
        <div className="flex items-baseline gap-5">
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-semibold text-black uppercase tracking-[-0.03em]">
            {title}
          </h2>
          {viewAllHref && (
            <Link
              to={viewAllHref}
              className="hidden sm:inline-block text-xs uppercase tracking-widest text-gray-400 hover:text-black transition-colors"
            >
              View All
            </Link>
          )}
        </div>

        <div className="flex items-center gap-3 md:gap-[23px]">
          <button
            onClick={handlePrev}
            disabled={!canPrev}
            className="w-10 h-10 md:w-[46px] md:h-[46px] border border-black flex items-center justify-center hover:bg-black hover:text-white transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-black"
            aria-label="Previous products"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={handleNext}
            disabled={!canNext}
            className="w-10 h-10 md:w-[46px] md:h-[46px] border border-black flex items-center justify-center hover:bg-black hover:text-white transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-black"
            aria-label="Next products"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {visibleProducts.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
