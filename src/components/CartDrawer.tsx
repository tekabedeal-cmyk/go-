import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useEffect } from "react";
import { useStore } from "../context/StoreContext";
import { formatEtb, KITCHEN_INFO } from "../data/menu";

export function CartDrawer() {
  const {
    cartOpen,
    setCartOpen,
    cart,
    cartCount,
    cartSubtotalCents,
    addToCart,
    decrementCartItem,
    removeCartItem,
    clearCart,
    navigate,
  } = useStore();

  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCartOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cartOpen, setCartOpen]);

  if (!cartOpen) return null;

  const handleCheckout = () => {
    setCartOpen(false);
    navigate("checkout");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Your bag"
    >
      <div
        className="absolute inset-0 bg-near-black/45 backdrop-blur-[2px]"
        onClick={() => setCartOpen(false)}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-md bg-surface h-full flex flex-col shadow-2xl animate-drawer-in">
        <div className="px-6 py-5 border-b border-line flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">Your bag</h2>
            <p className="text-xs text-muted mt-0.5">
              {KITCHEN_INFO.name}
              {cartCount > 0 ? ` · ${cartCount} ${cartCount === 1 ? "item" : "items"}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="w-10 h-10 rounded-full flex items-center justify-center text-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
            aria-label="Close bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-2xl bg-surface-muted flex items-center justify-center text-cocoa mb-4">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h3 className="font-display text-lg font-bold text-ink">
                Your bag is empty
              </h3>
              <p className="text-sm text-muted mt-1 max-w-xs">
                Browse freshly prepared Ethiopian and café dishes from our Kaliti kitchen.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate("menu");
                }}
                className="mt-6 px-5 py-2.5 min-h-[44px] rounded-xl bg-amber-brand text-near-black text-sm font-semibold hover:bg-amber-light transition-colors cursor-pointer"
              >
                Explore the menu
              </button>
            </div>
          ) : (
            <div className="divide-y divide-line">
              {cart.map((line) => (
                <div key={line.id} className="py-4 flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted">{line.categoryLabel}</p>
                    <h3 className="text-sm font-semibold text-ink mt-0.5 truncate">
                      {line.name}
                    </h3>
                    <p className="text-sm font-medium text-cocoa tabular-nums mt-1">
                      {formatEtb(line.priceCents * line.quantity)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="inline-flex items-center border border-line rounded-xl bg-canvas">
                      <button
                        type="button"
                        onClick={() => decrementCartItem(line.id)}
                        className="w-9 h-9 flex items-center justify-center text-ink hover:bg-surface-muted rounded-l-xl transition-colors cursor-pointer"
                        aria-label={`Remove one ${line.name}`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center text-sm font-semibold tabular-nums">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => addToCart(line)}
                        className="w-9 h-9 flex items-center justify-center text-ink hover:bg-surface-muted rounded-r-xl transition-colors cursor-pointer"
                        aria-label={`Add one more ${line.name}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeCartItem(line.id)}
                      className="w-9 h-9 flex items-center justify-center text-muted hover:text-danger hover:bg-danger-bg rounded-xl transition-colors cursor-pointer"
                      aria-label={`Remove ${line.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}

              <div className="pt-4">
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs font-medium text-muted hover:text-danger transition-colors cursor-pointer"
                >
                  Clear bag
                </button>
              </div>
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-5 border-t border-line bg-surface space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Food subtotal</span>
                <span className="font-semibold text-ink tabular-nums">
                  {formatEtb(cartSubtotalCents)}
                </span>
              </div>
              <p className="text-xs text-muted">
                Delivery fee is calculated from your drop-off pin during review.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCheckout}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-amber-brand text-near-black text-sm font-bold hover:bg-amber-light active:scale-[0.99] transition-all cursor-pointer"
            >
              Review order · {formatEtb(cartSubtotalCents)}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
