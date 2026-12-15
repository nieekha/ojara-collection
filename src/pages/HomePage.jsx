import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCarousel from '../components/ProductCarousel';
import { useCatalog } from '../context/CatalogContext';
import { srcSet, SIZES } from '../lib/img';

export default function HomePage() {
  const { HERO_SLIDES, MID_BANNER, HOME_COLLAGE, COLLECTIONS, INSTAGRAM_POSTS, PRODUCTS, STORE_INFO } = useCatalog();
  const [slideIndex, setSlideIndex] = useState(0);
  const navigate = useNavigate();
  const touchStartX = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [HERO_SLIDES.length]);

  const currentSlide = HERO_SLIDES[slideIndex % HERO_SLIDES.length];
  const featuredProducts = PRODUCTS.filter((p) => p.isFeatured);
  const bestSellers = PRODUCTS.filter((p) => p.isBestSeller);
  const newArrivals = PRODUCTS.filter((p) => p.isNewArrival);
  const [tile1, tile2, tile3, tile4] = HOME_COLLAGE;

  return (
    <main style={{ paddingTop: 'var(--header-height)' }}>
      {/* Hero Slider + Black Bottom Bar */}
      <section className="relative w-full bg-black">
        <div
          className="relative w-full aspect-[1512/491] max-h-[75vh] min-h-[420px] overflow-hidden touch-pan-y select-none"
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const delta = e.changedTouches[0].clientX - touchStartX.current;
            if (delta < -50) setSlideIndex((slideIndex + 1) % HERO_SLIDES.length);
            if (delta > 50)
              setSlideIndex((slideIndex - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
            touchStartX.current = null;
          }}
        >
          {HERO_SLIDES.map((slide, idx) => (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-700 ${
                idx === slideIndex ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              <img
                src={slide.image}
                srcSet={srcSet(slide.image)}
                sizes={SIZES.full}
                alt={slide.title}
                loading={idx === 0 ? 'eager' : 'lazy'}
                fetchpriority={idx === 0 ? 'high' : 'auto'}
                decoding="async"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/35 to-transparent" />
              <div className="absolute inset-0 max-w-[1512px] mx-auto px-4 sm:px-6 lg:px-[102px] flex flex-col justify-center items-start">
                {/* One main heading per page: the first slide's. */}
                {(() => {
                  const Heading = idx === 0 ? 'h1' : 'h2';
                  return (
                    <Heading className="font-display text-3xl sm:text-5xl md:text-6xl font-bold text-white uppercase tracking-tight mb-3 max-w-xl">
                      {slide.title}
                    </Heading>
                  );
                })()}
                <p className="text-sm sm:text-base md:text-lg text-white/85 mb-6 max-w-md font-light">
                  {slide.subtitle}
                </p>
                <Link
                  to={slide.ctaLink}
                  className="px-7 py-3 text-sm font-medium uppercase tracking-wider transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: slide.ctaBg,
                    color: slide.ctaTextColor,
                  }}
                >
                  {slide.ctaText}
                </Link>
              </div>
            </div>
          ))}

          <button
            onClick={() =>
              setSlideIndex((slideIndex - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
            }
            className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-black/30 hover:bg-black/60 text-white items-center justify-center transition-colors backdrop-blur-sm"
            aria-label="Previous slide"
          >
            <ChevronLeft size={22} />
          </button>
          <button
            onClick={() => setSlideIndex((slideIndex + 1) % HERO_SLIDES.length)}
            className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-black/30 hover:bg-black/60 text-white items-center justify-center transition-colors backdrop-blur-sm"
            aria-label="Next slide"
          >
            <ChevronRight size={22} />
          </button>

          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex gap-2">
            {HERO_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => setSlideIndex(idx)}
                className={`h-1.5 rounded-sm transition-all duration-300 ${
                  idx === slideIndex
                    ? 'bg-white w-10'
                    : 'bg-white/40 w-5 hover:bg-white/70'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>

        {/* Black Bottom Bar */}
        <div className="relative bg-black py-6 md:py-8">
          <div className="max-w-[1512px] mx-auto px-4 sm:px-6 lg:px-[102px] flex items-center justify-end gap-10 md:gap-[100px]">
            <Link
              to={currentSlide.barLeftLink}
              className="group relative inline-block text-white text-sm md:text-lg font-light hover:opacity-80 transition-all duration-300 hover:-translate-x-1"
            >
              {currentSlide.barLeftText}
              <span className="absolute left-0 -bottom-1 h-px w-0 bg-white transition-all duration-300 group-hover:w-full" />
            </Link>
            <Link
              to={currentSlide.barRightLink}
              className="group relative inline-block text-white text-sm md:text-lg font-light hover:opacity-80 transition-all duration-300 hover:-translate-x-1"
            >
              {currentSlide.barRightText}
              <span className="absolute left-0 -bottom-1 h-px w-0 bg-white transition-all duration-300 group-hover:w-full" />
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Carousel */}
      <ProductCarousel title="Featured" products={featuredProducts} viewAllHref="/shop" />

      {/* Mid-Page 3-Panel Editorial Showcase: Office Essentials, Winter Coats & Footwear */}
      <section className="w-full">
        <div className="grid grid-cols-1 md:grid-cols-3 w-full">
          <Link
            to="/shop?collection=office-essentials"
            className="group relative h-[340px] md:h-[480px] bg-gray-100 overflow-hidden block"
          >
            <img loading="lazy" decoding="async"
              src="/products/woolen-formal-fleece-2.jpg"
              srcSet={srcSet("/products/woolen-formal-fleece-2.jpg")}
              sizes={SIZES.half}
              alt="Office Essentials"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors" />
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 text-white">
              <h3 className="font-display text-2xl md:text-3xl font-bold uppercase tracking-tight mb-2">
                Office Essentials
              </h3>
              <p className="text-xs md:text-sm text-white/85 mb-4 max-w-xs">
                Woolen formal pants, belted trousers, and crisp poplin shirts.
              </p>
              <span className="px-5 py-2 text-xs uppercase tracking-wider bg-white text-black font-medium">
                Shop Office Essentials
              </span>
            </div>
          </Link>

          <Link
            to="/products/winter-pea-coat"
            className="group relative h-[340px] md:h-[480px] bg-gray-100 overflow-hidden block"
          >
            <img loading="lazy" decoding="async"
              src="/products/winter-pea-coat-1.jpg"
              srcSet={srcSet("/products/winter-pea-coat-1.jpg")}
              sizes={SIZES.half}
              alt="Winter Coats"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors" />
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 text-white">
              <h3 className="font-display text-2xl md:text-3xl font-bold uppercase tracking-tight mb-2">
                Winter Coats
              </h3>
              <p className="text-xs md:text-sm text-white/85 mb-4 max-w-xs">
                Belted winter pea coats and double-layer tailored outerwear.
              </p>
              <span className="px-5 py-2 text-xs uppercase tracking-wider bg-white text-black font-medium">
                Shop Winter Coats
              </span>
            </div>
          </Link>

          <Link
            to="/shop?collection=step-into-style"
            className="group relative h-[340px] md:h-[480px] bg-gray-100 overflow-hidden block"
          >
            <img loading="lazy" decoding="async"
              src="/products/DaHjPudE-kS-1.jpg"
              srcSet={srcSet("/products/DaHjPudE-kS-1.jpg")}
              sizes={SIZES.half}
              alt="Step Into Style"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors" />
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 text-white">
              <h3 className="font-display text-2xl md:text-3xl font-bold uppercase tracking-tight mb-2">
                Step Into Style
              </h3>
              <p className="text-xs md:text-sm text-white/85 mb-4 max-w-xs">
                Inside-fleece jeans, tops, slingback heels, and flat slides.
              </p>
              <span className="px-5 py-2 text-xs uppercase tracking-wider bg-white text-black font-medium">
                Explore All
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* Best Sellers Carousel -> Most Adored */}
      <ProductCarousel
        title="Most Adored"
        products={bestSellers}
        viewAllHref="/shop?sort=best-selling"
      />

      {/* Asymmetric 4-Tile Editorial Collage */}
      <section className="w-full relative z-0 overflow-hidden">
        <div className="flex h-[240px] sm:h-[380px] md:h-[650px]">
          <Link
            to={tile1.link}
            className="group relative h-full w-[60%] overflow-hidden bg-gray-100 block"
          >
            <img loading="lazy" decoding="async"
              src={tile1.image}
              srcSet={srcSet(tile1.image)}
              sizes={SIZES.half}
              alt={tile1.title}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              style={{ objectPosition: 'center 25%' }}
            />
            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/35 transition-colors" />
            <span className="absolute bottom-4 left-4 md:bottom-8 md:left-8 text-white font-display text-sm sm:text-xl md:text-2xl font-semibold uppercase tracking-wider">
              {tile1.title}
            </span>
          </Link>

          <div className="flex flex-col h-full w-[20%]">
            <Link
              to={tile2.link}
              className="group relative h-1/2 w-full overflow-hidden bg-gray-100 block"
            >
              <img loading="lazy" decoding="async"
                src={tile2.image}
                srcSet={srcSet(tile2.image)}
                sizes={SIZES.half}
                alt={tile2.title}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                style={{ objectPosition: 'center 25%' }}
              />
              <div className="absolute inset-0 bg-black/20 group-hover:bg-black/35 transition-colors" />
              <span className="absolute bottom-3 left-3 text-white font-display text-xs md:text-sm font-semibold uppercase tracking-wider">
                {tile2.title}
              </span>
            </Link>

            <Link
              to={tile3.link}
              className="group relative h-1/2 w-full overflow-hidden bg-gray-100 block"
            >
              <img loading="lazy" decoding="async"
                src={tile3.image}
                srcSet={srcSet(tile3.image)}
                sizes={SIZES.half}
                alt={tile3.title}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                style={{ objectPosition: 'center 25%' }}
              />
              <div className="absolute inset-0 bg-black/20 group-hover:bg-black/35 transition-colors" />
              <span className="absolute bottom-3 left-3 text-white font-display text-xs md:text-sm font-semibold uppercase tracking-wider">
                {tile3.title}
              </span>
            </Link>
          </div>

          <Link
            to={tile4.link}
            className="group relative h-full w-[20%] overflow-hidden bg-gray-100 block"
          >
            <img loading="lazy" decoding="async"
              src={tile4.image}
              srcSet={srcSet(tile4.image)}
              sizes={SIZES.half}
              alt={tile4.title}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              style={{ objectPosition: 'center 25%' }}
            />
            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/35 transition-colors" />
            <span className="absolute bottom-4 left-3 md:bottom-8 md:left-5 text-white font-display text-xs md:text-sm font-semibold uppercase tracking-wider">
              {tile4.title}
            </span>
          </Link>
        </div>
      </section>

      {/* About Ojara Collection */}
      <section className="bg-gray-100 py-20 text-center">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="font-display text-3xl md:text-4xl font-medium text-black mb-6">
            ABOUT OJARA COLLECTION
          </h2>
          <p className="text-gray-500 text-lg leading-relaxed mb-8">
            At Ojara Collection, we believe dressing well should feel effortless and timeless.
            <br />
            We curate old-money tailoring, structured long coats, formal trousers, and
            warm cotton jeans crafted for quiet confidence and lasting appeal.
          </p>
          <div className="inline-block border border-black px-6 py-2 text-sm font-medium tracking-wider">
            EST. {STORE_INFO.est}
          </div>
        </div>
      </section>

      {/* New Arrivals Carousel -> Just Landed */}
      <ProductCarousel
        title="Just Landed"
        products={newArrivals}
        viewAllHref="/shop?sort=newest"
      />

      {/* Office Essentials */}
      <section className="max-w-[1512px] mx-auto px-4 sm:px-6 lg:px-[102px] py-14 md:py-[82px]">
        <div className="flex items-center justify-between mb-10">
          <h2 className="font-display text-3xl md:text-4xl font-bold text-black">
            Office Essentials
          </h2>
          <Link
            to="/shop?collection=office-essentials"
            className="text-sm font-medium text-gray-500 hover:text-black flex items-center gap-1"
          >
            View All <ChevronRight size={16} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {COLLECTIONS.map((col) => (
            <Link
              key={col.id}
              to={`/shop?collection=${col.id}`}
              className="group relative aspect-[16/9] bg-gray-100 overflow-hidden rounded-sm block"
            >
              <img loading="lazy" decoding="async"
                src={col.image}
                srcSet={srcSet(col.image)}
                sizes={SIZES.half}
                alt={col.name}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              <div className="absolute bottom-6 left-6 right-6 text-white">
                <h3 className="font-display text-2xl font-bold uppercase tracking-tight">
                  {col.name}
                </h3>
                <p className="text-sm text-white/80 mt-1">{col.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Instagram Showcase */}
      <section className="w-full bg-white py-16 md:py-20">
        <div className="max-w-[1512px] mx-auto px-4 sm:px-6 lg:px-[102px]">
          <a
            href={STORE_INFO.social.instagram}
            target="_blank"
            rel="noreferrer"
            className="block font-display text-3xl md:text-4xl font-bold text-black text-center mb-10 hover:opacity-70 transition-opacity"
          >
            @{STORE_INFO.instagramHandle}
          </a>

          <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-4 -mx-4 px-4 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:pb-0 md:mx-0 md:px-0">
            {INSTAGRAM_POSTS.map((post, idx) => (
              <a
                key={post.id}
                href={post.link}
                target="_blank"
                rel="noreferrer"
                className={`group relative block shrink-0 w-[65vw] sm:w-[55vw] md:w-auto aspect-[3/4] overflow-hidden bg-gray-100 rounded-sm snap-start ${
                  idx % 2 === 1 ? 'md:mt-8' : 'md:mt-0'
                }`}
              >
                <img loading="lazy" decoding="async"
                  src={post.image}
                  srcSet={srcSet(post.image)}
                  sizes={SIZES.card}
                  alt={`@${STORE_INFO.instagramHandle} on Instagram`}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </a>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
