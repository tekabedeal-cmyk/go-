import { ArrowRight, ChevronLeft, ChevronRight, ShoppingBag, Utensils } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "../context/StoreContext";
import {
  formatEtbCompact,
  HERO_SLIDES,
  KITCHEN_INFO,
  MENU_ITEMS,
  type MenuItem,
} from "../data/menu";

const SLIDE_INTERVAL_MS = 5500;

interface ResolvedHeroSlide {
  item: MenuItem;
  tagline: string;
  alt: string;
}

export function HeroSlideshow() {
  const { addToCart, navigate } = useStore();

  const slides = useMemo<ResolvedHeroSlide[]>(() => {
    const byId = new Map(MENU_ITEMS.map((item) => [item.id, item]));
    return HERO_SLIDES.flatMap((meta) => {
      const item = byId.get(meta.itemId);
      return item ? [{ item, tagline: meta.tagline, alt: meta.alt }] : [];
    });
  }, []);

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [failedImages, setFailedImages] = useState<Set<string>>(() => new Set());
  const touchStartXRef = useRef<number | null>(null);
  const pointerFocusedRef = useRef(false);

  const count = slides.length;
  const activeSlide = slides[activeIndex];

  useEffect(() => {
    if (paused || count <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((curr) => (curr + 1) % count);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [paused, count, activeIndex]);

  if (!activeSlide) return null;

  const goTo = (nextIdx: number) => {
    setActiveIndex(((nextIdx % count) + count) % count);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goTo(activeIndex - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goTo(activeIndex + 1);
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX;
    if (typeof endX !== "number") return;
    const deltaX = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(deltaX) > 48) {
      goTo(deltaX < 0 ? activeIndex + 1 : activeIndex - 1);
    }
  };

  const activeNum = String(activeIndex + 1).padStart(2, "0");
  const totalNum = String(count).padStart(2, "0");

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Go Foodie featured specials"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setPaused(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") setPaused(false);
      }}
      onPointerDown={() => {
        pointerFocusedRef.current = true;
      }}
      onFocus={() => {
        if (!pointerFocusedRef.current) setPaused(true);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
      onKeyDown={(e) => {
        pointerFocusedRef.current = false;
        handleKeyDown(e);
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`relative rounded-3xl overflow-hidden flex items-stretch bg-gradient-to-r from-[#2D1408] via-[#5C2B11] to-[#1A0E08] shadow-sm min-h-[245px] sm:min-h-[300px] md:min-h-[350px] lg:min-h-[410px] ${
        paused ? "hero-paused" : ""
      }`}
    >
      {/* Ambient GPU-composited warm amber glows behind the left advert area */}
      <div
        aria-hidden="true"
        className="hero-glow-a pointer-events-none absolute -top-24 -left-16 w-80 h-80 rounded-full bg-[#FF9718]/30 blur-3xl z-0"
      />
      <div
        aria-hidden="true"
        className="hero-glow-b pointer-events-none absolute -bottom-28 left-[10%] w-96 h-96 rounded-full bg-[#CD6921]/30 blur-3xl z-0"
      />

      {/* Overlapping Right-Side Dish Slideshow (extends gently past center with silky alpha blend) */}
      <div className="absolute inset-y-0 right-0 w-[68%] sm:w-[66%] z-10 overflow-hidden hero-photo-blend">
        {slides.map((slide, idx) => {
          const isActive = idx === activeIndex;
          const imgFailed = !slide.item.imageUrl || failedImages.has(slide.item.id);
          return (
            <div
              key={slide.item.id}
              aria-hidden={!isActive}
              className={`absolute inset-0 transition-opacity duration-500 ease-out ${
                isActive ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
              }`}
            >
              {imgFailed ? (
                <div className="w-full h-full bg-gradient-to-br from-[#2B160B] via-[#4A2512] to-[#1A130F] flex flex-col items-center justify-center text-[#FFE4CA] gap-2 p-4 text-center">
                  <Utensils className="w-8 h-8 opacity-75" />
                  <p className="font-display text-sm sm:text-lg font-bold">{slide.item.name}</p>
                </div>
              ) : (
                <img
                  src={slide.item.imageUrl}
                  alt={slide.alt}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => {
                      const next = new Set(prev);
                      next.add(slide.item.id);
                      return next;
                    })
                  }
                  className={`w-full h-full object-cover object-[58%_center] ${
                    isActive ? "animate-hero-zoom" : ""
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Soft continuous left-to-right readability veil matching espresso base */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#2D1408]/90 via-[#3D1C0B]/45 via-[44%] to-transparent"
      />

      {/* Quiet bottom-right scrim for slide controls */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/50 via-black/15 to-transparent z-20"
      />

      {/* Left Half: Advert Copy floating cleanly over the seamless gradient */}
      <div className="relative z-20 w-[56%] sm:w-[52%] md:w-[48%] px-4 py-5 sm:px-7 sm:py-7 md:px-9 md:py-8 lg:px-11 lg:py-10 flex flex-col justify-between min-w-0">
        {/* Animated Slide Copy */}
        <div key={activeSlide.item.id} className="relative z-10 animate-hero-copy min-w-0">
          <p className="text-[11px] sm:text-xs md:text-sm font-medium text-[#FFE4CA] tracking-[0.01em] truncate">
            {activeSlide.item.categoryLabel}
            {activeSlide.item.fasting ? " · Fasting" : ""}
            <span className="hidden sm:inline"> · {KITCHEN_INFO.address}</span>
          </p>

          <h1
            className="mt-2 sm:mt-3 font-display font-bold tracking-tight text-white leading-[1.06]"
            style={{
              fontSize: "clamp(1.25rem, 3.1vw, 3.1rem)",
              textWrap: "balance",
            }}
          >
            {activeSlide.item.name}
          </h1>

          <p className="hidden sm:block mt-2.5 text-xs md:text-sm lg:text-[15px] text-white/85 leading-relaxed max-w-[36ch]">
            {activeSlide.tagline}
          </p>

          <p className="mt-2.5 sm:mt-4 font-display text-base sm:text-xl md:text-2xl font-bold text-[#FFD599] tabular-nums tracking-[0.01em]">
            {formatEtbCompact(activeSlide.item.priceCents)}
          </p>
        </div>

        {/* Actions + Interactive Slide Progress */}
        <div className="relative z-10 mt-4 sm:mt-6 space-y-3 sm:space-y-5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="button"
              onClick={() => addToCart(activeSlide.item)}
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 py-2 sm:px-5 sm:py-3 min-h-[38px] sm:min-h-[44px] rounded-xl bg-amber-brand text-near-black text-xs sm:text-sm font-bold hover:bg-amber-light active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Add to bag</span>
            </button>

            <button
              type="button"
              onClick={() => navigate("menu")}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs md:text-sm font-semibold text-white/90 hover:text-white underline underline-offset-4 decoration-white/40 hover:decoration-white transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <span>Browse full menu</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Slim progress bars */}
          <div
            className="flex items-center gap-1.5 sm:gap-2 max-w-[260px]"
            role="tablist"
            aria-label="Choose featured dish slide"
          >
            {slides.map((slide, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={slide.item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Show ${slide.item.name}`}
                  onClick={() => goTo(idx)}
                  className="group flex-1 py-1.5 sm:py-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-light rounded"
                >
                  <span className="block h-1 w-full rounded-full bg-white/25 overflow-hidden">
                    {isActive ? (
                      <span
                        key={`${slide.item.id}-${activeIndex}`}
                        className="block h-full w-full bg-amber-brand animate-hero-progress"
                      />
                    ) : (
                      <span
                        className={`block h-full w-full transition-colors ${
                          idx < activeIndex ? "bg-white/65" : "bg-transparent group-hover:bg-white/40"
                        }`}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom-right slide controls */}
      <div className="absolute bottom-2.5 right-2.5 sm:bottom-3.5 sm:right-4 z-30 flex items-center gap-1.5 sm:gap-2">
        <span className="hidden sm:inline text-xs font-medium text-white/90 tabular-nums mr-1 select-none">
          {activeNum} / {totalNum}
        </span>
        <button
          type="button"
          onClick={() => goTo(activeIndex - 1)}
          aria-label="Previous featured dish"
          className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-light"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => goTo(activeIndex + 1)}
          aria-label="Next featured dish"
          className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-light"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
