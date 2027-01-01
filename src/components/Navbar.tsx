import { ClipboardList, Home, ShoppingBag, User, UtensilsCrossed } from "lucide-react";
import { useStore } from "../context/StoreContext";
import type { AppView } from "../types";

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "menu", label: "Menu" },
  { id: "orders", label: "Orders" },
  { id: "account", label: "Account" },
];

function isNavActive(currentView: AppView, tabId: AppView): boolean {
  if (tabId === "menu") {
    return currentView === "menu" || currentView === "checkout" || currentView === "payment";
  }
  if (tabId === "orders") {
    return currentView === "orders" || currentView === "tracking";
  }
  return currentView === tabId;
}

export function Navbar() {
  const { view, navigate, cartCount, setCartOpen } = useStore();

  return (
    <header className="sticky top-0 z-30 h-16 bg-surface/95 backdrop-blur-md border-b border-line">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand mark */}
        <button
          type="button"
          onClick={() => navigate("home")}
          className="font-display text-xl font-bold tracking-tight text-cocoa whitespace-nowrap shrink-0 flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-brand rounded-md cursor-pointer"
          aria-label="Go Foodie home"
        >
          <img
            src={`${import.meta.env.BASE_URL}src/assets/brand/gofoodie-app-icon.png`}
            alt=""
            className="w-7 h-7 rounded-lg object-cover shrink-0"
            referrerPolicy="no-referrer"
          />
          <span>Go Foodie</span>
        </button>

        {/* Zone 2: Clean single-line typography nav links */}
        <nav
          className="hidden md:flex items-center gap-8"
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => {
            const active = isNavActive(view, item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-brand rounded ${
                  active ? "text-ink" : "text-muted hover:text-ink"
                }`}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-cocoa"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-amber-brand text-near-black text-sm font-semibold whitespace-nowrap shrink-0 hover:bg-amber-light active:scale-[0.98] transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cocoa focus-visible:ring-offset-2"
            aria-label={`Open bag, ${cartCount} items`}
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span>Bag{cartCount > 0 ? ` (${cartCount})` : ""}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export function MobileTabBar() {
  const { view, navigate } = useStore();

  const items: { id: AppView; label: string; icon: typeof Home }[] = [
    { id: "home", label: "Home", icon: Home },
    { id: "menu", label: "Menu", icon: UtensilsCrossed },
    { id: "orders", label: "Orders", icon: ClipboardList },
    { id: "account", label: "Account", icon: User },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-surface/95 backdrop-blur-md border-t border-line grid grid-cols-4 items-center px-1"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = isNavActive(view, item.id);
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => navigate(item.id)}
            aria-current={active ? "page" : undefined}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors cursor-pointer ${
              active ? "text-cocoa font-semibold" : "text-muted hover:text-ink"
            }`}
          >
            <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
            <span className="text-[11px] leading-none whitespace-nowrap">
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
