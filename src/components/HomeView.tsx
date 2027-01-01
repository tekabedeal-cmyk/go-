import { ArrowRight, MapPin, Plus, ShieldCheck, Utensils } from "lucide-react";
import { useMemo } from "react";
import { useStore } from "../context/StoreContext";
import {
  formatEtbCompact,
  HERO_IMAGE,
  KITCHEN_INFO,
  MENU_CATEGORIES,
} from "../data/menu";
import { isActiveOrder, SHORT_STATUS_LABELS } from "../utils/delivery";

export function HomeView() {
  const { navigate, addToCart, orders, menuItems, menuLoading, menuError, refreshMenu } = useStore();

  const signatureDishes = useMemo(
    () => menuItems.filter((item) => item.featured && item.imageUrl).slice(0, 6),
    [menuItems],
  );

  const activeOrder = useMemo(
    () => orders.find((o) => isActiveOrder(o)) ?? null,
    [orders],
  );

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of menuItems) {
      map.set(item.categoryId, (map.get(item.categoryId) ?? 0) + 1);
    }
    return map;
  }, [menuItems]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-16 space-y-16 lg:space-y-20">
      {/* Active Order Return Banner (real order state only) */}
      {activeOrder && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:px-6 rounded-2xl bg-surface-warm border border-line">
          <div className="min-w-0">
            <p className="text-xs font-medium text-cocoa">
              {SHORT_STATUS_LABELS[activeOrder.status]} · {activeOrder.code}
            </p>
            <p className="text-sm font-semibold text-ink mt-0.5 truncate">
              {activeOrder.status === "PAYMENT_PENDING"
                ? "Finish uploading your payment receipt to start preparation."
                : `${activeOrder.lines.length} ${activeOrder.lines.length === 1 ? "item" : "items"} · ${activeOrder.dropoff.address}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              navigate(
                activeOrder.status === "PAYMENT_PENDING" ? "payment" : "tracking",
                { orderId: activeOrder.id },
              )
            }
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl bg-cocoa text-white text-sm font-semibold whitespace-nowrap shrink-0 hover:bg-cocoa-deep transition-colors cursor-pointer"
          >
            <span>
              {activeOrder.status === "PAYMENT_PENDING"
                ? "Complete payment"
                : "Track order"}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Section 1: Storefront Split Hero */}
      <section className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-5 flex flex-col justify-center">
          <p className="text-sm font-medium text-cocoa">
            {KITCHEN_INFO.address}
          </p>
          <h1
            className="mt-2 font-display font-bold tracking-tight text-ink leading-[1.06]"
            style={{
              fontSize: "clamp(2.5rem, 4.6vw, 3.75rem)",
              textWrap: "balance",
            }}
          >
            Fresh from our kitchen.
          </h1>

          <div className="mt-7 flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate("menu")}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[48px] rounded-xl bg-amber-brand text-near-black text-sm font-bold hover:bg-amber-light active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
            >
              <span>Order now</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-3xl overflow-hidden bg-surface-muted min-h-[260px] lg:min-h-[400px]">
          <img
            src={HERO_IMAGE}
            alt="Go Foodie spread featuring sizzling tibs, brioche burger, artisan pizza, and fresh salad"
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
      </section>

      {menuError && (
        <div role="alert" className="rounded-xl border border-danger/30 bg-danger-bg p-4 text-sm text-danger">
          <p>We couldn’t load current menu and prices from Go Foodie.</p>
          <button type="button" onClick={() => void refreshMenu()} className="mt-2 font-semibold underline underline-offset-2">Try again</button>
        </div>
      )}

      {/* Section 2: Featured Signature Dishes (3-column uniform grid) */}
      <section className="space-y-6">
        <div className="flex items-end justify-between gap-4 border-b border-line pb-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              Kitchen favorites
            </h2>
            <p className="text-sm text-muted mt-1">
              Most-ordered plates from our Kaliti kitchen.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("menu")}
            className="text-sm font-semibold text-cocoa hover:text-cocoa-deep whitespace-nowrap shrink-0 cursor-pointer"
          >
            Full menu ({menuItems.length})
          </button>
        </div>

        {menuLoading ? (
          <p className="py-8 text-center text-sm text-muted">Loading the current menu…</p>
        ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {signatureDishes.map((dish) => (
            <article
              key={dish.id}
              className="group bg-surface rounded-2xl border border-line overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="aspect-[4/3] w-full bg-surface-muted overflow-hidden relative">
                {dish.imageUrl ? (
                  <img
                    src={dish.imageUrl}
                    alt={dish.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-cocoa/40">
                    <Utensils className="w-10 h-10" />
                  </div>
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-xs text-muted">
                    {dish.categoryLabel}
                    {dish.fasting ? " · Fasting friendly" : ""}
                  </p>
                  <h3 className="mt-1 font-display text-lg font-bold text-ink leading-snug">
                    {dish.name}
                  </h3>
                </div>
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-line/70">
                  <span className="text-base font-bold text-ink tabular-nums">
                    {formatEtbCompact(dish.priceCents)}
                  </span>
                  <button
                    type="button"
                    onClick={() => addToCart(dish)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-surface-warm text-cocoa text-xs font-bold hover:bg-amber-brand hover:text-near-black transition-colors cursor-pointer"
                    aria-label={`Add ${dish.name} to bag`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
        )}
      </section>

      {/* Section 3: Browse by Kitchen Category */}
      <section className="space-y-6">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            Explore by category
          </h2>
          <p className="text-sm text-muted mt-1">
            Jump straight to breakfast, traditional plates, burgers, pizza, and more.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {MENU_CATEGORIES.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => navigate("menu", { category: category.id })}
              className="text-left p-4 rounded-2xl bg-surface border border-line hover:border-cocoa/40 hover:bg-surface-warm/40 transition-colors cursor-pointer flex flex-col justify-between min-h-[96px]"
            >
              <div>
                <h3 className="font-display text-base font-bold text-ink">
                  {category.label}
                </h3>
                <p className="text-xs text-muted mt-1 line-clamp-2">
                  {category.description}
                </p>
              </div>
              <p className="text-xs font-medium text-cocoa mt-3 tabular-nums">
                {categoryCounts.get(category.id) ?? 0} dishes
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Section 4: Kitchen Promise & Location */}
      <section className="grid md:grid-cols-3 gap-6 border-t border-line pt-12">
        <div className="space-y-2">
          <Utensils className="w-5 h-5 text-cocoa" />
          <h3 className="font-display text-base font-bold text-ink">
            One kitchen, zero middlemen
          </h3>
          <p className="text-sm text-muted leading-relaxed">
            Every order comes straight from Go Foodie Café &amp; Restaurant with
            exact printed-menu pricing in ETB.
          </p>
        </div>
        <div className="space-y-2">
          <ShieldCheck className="w-5 h-5 text-cocoa" />
          <h3 className="font-display text-base font-bold text-ink">
            Verified payment &amp; live status
          </h3>
          <p className="text-sm text-muted leading-relaxed">
            Pay securely via Telebirr or CBE receipt upload and track each real
            milestone from kitchen prep to handover confirmation.
          </p>
        </div>
        <div className="space-y-2">
          <MapPin className="w-5 h-5 text-cocoa" />
          <h3 className="font-display text-base font-bold text-ink">
            {KITCHEN_INFO.address}
          </h3>
          <p className="text-sm text-muted leading-relaxed">
            Delivering across Kaliti, Saris, Gotera, Tulu Dimtu, and nearby Addis Ababa.
          </p>
          <a
            href={KITCHEN_INFO.mapsUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-block text-xs font-semibold text-cocoa hover:underline pt-1"
          >
            Open kitchen location in Maps
          </a>
        </div>
      </section>
    </div>
  );
}
