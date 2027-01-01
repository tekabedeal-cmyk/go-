import { Minus, Plus, Search, ShoppingBag, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useStore } from "../context/StoreContext";
import {
  formatEtbCompact,
  MENU_CATEGORIES,
  type MenuItem,
} from "../data/menu";

export function MenuView() {
  const {
    selectedCategory,
    navigate,
    cart,
    cartCount,
    cartSubtotalCents,
    menuItems,
    menuLoading,
    menuError,
    refreshMenu,
    addToCart,
    decrementCartItem,
    setCartOpen,
  } = useStore();

  const [query, setQuery] = useState("");
  const [fastingOnly, setFastingOnly] = useState(false);

  const qtyById = useMemo(() => {
    const map = new Map<string, number>();
    for (const line of cart) map.set(line.id, line.quantity);
    return map;
  }, [cart]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (selectedCategory !== "all" && item.categoryId !== selectedCategory) {
        return false;
      }
      if (fastingOnly && !item.fasting) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [menuItems, selectedCategory, fastingOnly, query]);

  const groupedItems = useMemo(() => {
    const groups: { id: string; label: string; items: MenuItem[] }[] = [];
    for (const cat of MENU_CATEGORIES) {
      const items = filteredItems.filter((i) => i.categoryId === cat.id);
      if (items.length > 0) {
        groups.push({ id: cat.id, label: cat.label, items });
      }
    }
    return groups;
  }, [filteredItems]);

  const visibleCategories = MENU_CATEGORIES.filter((category) =>
    menuItems.some((item) => item.categoryId === category.id),
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-32 md:pb-16">
      {/* Menu Heading */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-line">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
            Go Foodie Menu
          </h1>
          <p className="text-sm text-muted mt-1.5 tabular-nums">
            {filteredItems.length} of {menuItems.length} dishes · Live prices in Ethiopian Birr (ETB)
          </p>
        </div>

        {/* Search + Fasting toggle */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dishes or categories"
              aria-label="Search menu"
              className="w-full h-11 pl-10 pr-9 rounded-xl bg-surface border border-line text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-amber-brand/60 focus:border-cocoa"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="w-8 h-8 flex items-center justify-center text-muted hover:text-ink absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setFastingOnly((prev) => !prev)}
            aria-pressed={fastingOnly}
            className={`h-11 px-4 rounded-xl text-sm font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
              fastingOnly
                ? "bg-success-bg border-success text-success"
                : "bg-surface border-line text-ink hover:bg-surface-muted"
            }`}
          >
            Fasting friendly
          </button>
        </div>
      </div>

      {menuLoading && (
        <p className="py-8 text-center text-sm text-muted">Loading the current Go Foodie menu…</p>
      )}
      {menuError && (
        <div role="alert" className="my-6 rounded-xl border border-danger/30 bg-danger-bg p-4 text-sm text-danger">
          <p>{menuError}</p>
          <button type="button" onClick={() => void refreshMenu()} className="mt-2 font-semibold underline underline-offset-2">Retry menu loading</button>
        </div>
      )}
      {!menuLoading && !menuError && menuItems.length === 0 && (
        <p className="py-8 text-center text-sm text-muted">No customer menu items are available right now.</p>
      )}

      {/* Category Filter Rail */}
      <div
        className="flex items-center gap-2 overflow-x-auto no-scrollbar py-5 border-b border-line"
        role="tablist"
        aria-label="Menu categories"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategory === "all"}
          onClick={() => navigate("menu", { category: "all" })}
          className={`min-h-[40px] px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            selectedCategory === "all"
              ? "bg-cocoa text-white"
              : "bg-surface text-ink border border-line hover:bg-surface-muted"
          }`}
        >
          All
        </button>
        {visibleCategories.map((category) => {
          const active = selectedCategory === category.id;
          return (
            <button
              key={category.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => navigate("menu", { category: category.id })}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? "bg-cocoa text-white"
                  : "bg-surface text-ink border border-line hover:bg-surface-muted"
              }`}
            >
              {category.label}
            </button>
          );
        })}
      </div>

      {/* Results */}
      {groupedItems.length === 0 ? (
        <div className="py-20 text-center">
          <h2 className="font-display text-xl font-bold text-ink">
            No matching dishes found
          </h2>
          <p className="text-sm text-muted mt-1.5">
            Try clearing your search or switching back to all categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFastingOnly(false);
              navigate("menu", { category: "all" });
            }}
            className="mt-5 px-5 py-2.5 min-h-[44px] rounded-xl bg-cocoa text-white text-sm font-semibold hover:bg-cocoa-deep transition-colors cursor-pointer"
          >
            Show full menu
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-12">
          {groupedItems.map((group) => (
            <section key={group.id} className="space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display text-2xl font-bold text-ink">
                  {group.label}
                </h2>
                <span className="text-xs text-muted tabular-nums">
                  {group.items.length} {group.items.length === 1 ? "item" : "items"}
                </span>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {group.items.map((item) => {
                  const qty = qtyById.get(item.id) ?? 0;
                  return (
                    <article
                      key={item.id}
                      className={`p-4 rounded-2xl bg-surface border transition-colors flex flex-col justify-between gap-4 ${
                        qty > 0 ? "border-amber-brand/70 bg-surface-warm/30" : "border-line"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-base font-semibold text-ink leading-snug">
                            {item.name}
                          </h3>
                          <p className="text-xs text-muted mt-1">
                            {item.categoryLabel}
                            {item.fasting ? " · Fasting" : ""}
                          </p>
                        </div>
                        {item.imageUrl && (
                          <img
                            src={item.imageUrl}
                            alt=""
                            className="w-24 aspect-[16/9] rounded-xl object-cover shrink-0 bg-surface-muted"
                            referrerPolicy="no-referrer"
                          />
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-2 border-t border-line/60">
                        <span className="text-sm font-bold text-ink tabular-nums">
                          {formatEtbCompact(item.priceCents)}
                        </span>

                        {qty === 0 ? (
                          <button
                            type="button"
                            onClick={() => addToCart(item)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-surface-muted text-ink text-xs font-bold hover:bg-amber-brand hover:text-near-black transition-colors cursor-pointer"
                            aria-label={`Add ${item.name} to bag`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add</span>
                          </button>
                        ) : (
                          <div className="inline-flex items-center rounded-xl bg-amber-brand text-near-black">
                            <button
                              type="button"
                              onClick={() => decrementCartItem(item.id)}
                              className="w-9 h-9 flex items-center justify-center rounded-l-xl hover:bg-amber-light transition-colors cursor-pointer"
                              aria-label={`Remove one ${item.name}`}
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-6 text-center text-xs font-bold tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => addToCart(item)}
                              className="w-9 h-9 flex items-center justify-center rounded-r-xl hover:bg-amber-light transition-colors cursor-pointer"
                              aria-label={`Add another ${item.name}`}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Floating bag shortcut when items are added on mobile */}
      {cartCount > 0 && (
        <div className="md:hidden fixed bottom-[72px] left-4 right-4 z-20">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="w-full min-h-[48px] px-5 rounded-xl bg-cocoa text-white shadow-lg flex items-center justify-between text-sm font-semibold cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" />
              View bag ({cartCount})
            </span>
            <span className="tabular-nums">{formatEtbCompact(cartSubtotalCents)}</span>
          </button>
        </div>
      )}
    </div>
  );
}
