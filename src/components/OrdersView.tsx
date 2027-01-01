import { ChevronRight, RotateCcw, Search, ShieldAlert, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useStore } from "../context/StoreContext";
import { formatEtb } from "../data/menu";
import {
  formatOrderDate,
  INCIDENT_BANNER,
  isActiveOrder,
  STATUS_LABELS,
} from "../utils/delivery";

type OrderFilter = "all" | "active" | "completed" | "cancelled";

const FILTERS: { id: OrderFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
];

export function OrdersView() {
  const { orders, navigate, reorderIntoCart } = useStore();
  const [filter, setFilter] = useState<OrderFilter>("all");
  const [query, setQuery] = useState("");

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = orders.filter((order) => {
      if (filter === "active" && !isActiveOrder(order)) return false;
      if (filter === "completed" && order.status !== "COMPLETED") return false;
      if (filter === "cancelled" && order.status !== "CANCELLED") return false;
      if (!q) return true;
      return (
        order.code.toLowerCase().includes(q) ||
        order.dropoff.address.toLowerCase().includes(q) ||
        order.lines.some((l) => l.name.toLowerCase().includes(q))
      );
    });
    // Pin active orders on top, newest first within each group
    return matched.sort((a, b) => {
      const aAct = isActiveOrder(a) ? 1 : 0;
      const bAct = isActiveOrder(b) ? 1 : 0;
      if (aAct !== bAct) return bAct - aAct;
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    });
  }, [orders, filter, query]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-24 md:pb-16 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
            Orders
          </h1>
          <p className="text-sm text-muted mt-1">
            Follow active deliveries or reorder past favorites.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by code or dish"
            aria-label="Search orders"
            className="w-full h-11 pl-10 pr-9 rounded-xl bg-surface border border-line text-sm text-ink focus:outline-none focus:ring-2 focus:ring-amber-brand/60 focus:border-cocoa"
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
      </div>

      {/* Interactive filter bar */}
      <div
        className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface-muted"
        role="tablist"
        aria-label="Filter orders"
      >
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f.id)}
              className={`px-4 py-2 min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? "bg-surface text-ink shadow-sm"
                  : "text-muted hover:text-ink"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {filteredOrders.length === 0 ? (
        <div className="py-16 px-6 rounded-2xl border border-dashed border-line bg-surface text-center">
          <h2 className="font-display text-xl font-bold text-ink">
            {orders.length === 0 ? "No orders yet" : "No matching orders"}
          </h2>
          <p className="text-sm text-muted mt-1.5">
            {orders.length === 0
              ? "Place your first order from the Go Foodie menu to track it here."
              : "Try another filter or clear your search term."}
          </p>
          <button
            type="button"
            onClick={() => navigate("menu")}
            className="mt-5 px-5 py-2.5 min-h-[44px] rounded-xl bg-amber-brand text-near-black text-sm font-bold hover:bg-amber-light cursor-pointer"
          >
            Browse menu
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const active = isActiveOrder(order);
            const itemSummary = order.lines
              .map((l) => `${l.quantity}× ${l.name}`)
              .join(", ");
            return (
              <article
                key={order.id}
                className={`p-5 sm:p-6 rounded-2xl bg-surface border transition-colors ${
                  active ? "border-cocoa/40" : "border-line"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        order.status === "PAYMENT_PENDING" ? "payment" : "tracking",
                        { orderId: order.id },
                      )
                    }
                    className="flex-1 text-left min-w-0 cursor-pointer group"
                  >
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
                      <span className="font-mono font-bold text-cocoa">
                        {order.code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {formatOrderDate(order.createdAt)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          order.status === "CANCELLED"
                            ? "text-danger font-medium"
                            : active
                              ? "text-cocoa font-semibold"
                              : "text-success font-medium"
                        }
                      >
                        {STATUS_LABELS[order.status]}
                      </span>
                    </div>

                    <p className="text-base font-semibold text-ink mt-1.5 group-hover:text-cocoa transition-colors truncate">
                      {itemSummary}
                    </p>
                    <p className="text-xs text-muted mt-1 truncate">
                      {order.dropoff.address}
                    </p>

                    {order.problemFlag && (
                      <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-warning">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>{INCIDENT_BANNER}</span>
                      </p>
                    )}
                  </button>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-line">
                    <span className="font-display text-lg font-bold text-ink tabular-nums">
                      {formatEtb(order.totalCents)}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => reorderIntoCart(order)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg border border-line bg-canvas text-xs font-semibold text-ink hover:bg-surface-muted transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reorder</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            order.status === "PAYMENT_PENDING" ? "payment" : "tracking",
                            { orderId: order.id },
                          )
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-lg bg-surface-warm text-xs font-semibold text-cocoa hover:bg-amber-brand hover:text-near-black transition-colors cursor-pointer"
                      >
                        <span>
                          {order.status === "PAYMENT_PENDING" ? "Pay" : "Details"}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
