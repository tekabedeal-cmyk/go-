import {
  AlertTriangle,
  ArrowLeft,
  Check,
  FastForward,
  Phone,
  RotateCcw,
  ShieldAlert,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useStore } from "../context/StoreContext";
import { formatEtb } from "../data/menu";
import {
  CANCEL_REASONS,
  canCancelOrder,
  canConfirmReceipt,
  formatOrderDate,
  formatOrderTime,
  INCIDENT_BANNER,
  isTerminalOrder,
  ISSUE_CATEGORIES,
  STATUS_LABELS,
} from "../utils/delivery";
import { LocationMap } from "./LocationMap";

const PROGRESS_STAGES = [
  { key: "placed", label: "Placed", match: ["PAYMENT_PENDING", "SUBMITTED"] },
  { key: "kitchen", label: "Kitchen", match: ["ACCEPTED", "PREPARING", "READY_FOR_RIDER"] },
  {
    key: "rider",
    label: "On the way",
    match: ["DRIVER_ASSIGNED", "DRIVER_EN_ROUTE", "ARRIVED_AT_PICKUP", "PICKED_UP", "IN_TRANSIT", "ARRIVED_AT_DROPOFF"],
  },
  { key: "delivered", label: "Delivered", match: ["DELIVERED", "COMPLETED"] },
] as const;

function getStageIndex(status: string): number {
  for (let i = 0; i < PROGRESS_STAGES.length; i++) {
    if ((PROGRESS_STAGES[i]!.match as readonly string[]).includes(status)) return i;
  }
  return -1;
}

export function TrackingView() {
  const {
    orders,
    activeOrderId,
    navigate,
    advanceOrderStatus,
    cancelOrder,
    confirmReceipt,
    reportIssue,
    reorderIntoCart,
  } = useStore();

  const order = orders.find((o) => o.id === activeOrderId) ?? orders[0] ?? null;

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [issueOpen, setIssueOpen] = useState(false);
  const [issueCategory, setIssueCategory] = useState<string>(ISSUE_CATEGORIES[0]);
  const [issueDescription, setIssueDescription] = useState("");

  useEffect(() => {
    if (!cancelOpen && !issueOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCancelOpen(false);
        setIssueOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cancelOpen, issueOpen]);

  if (!order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-ink">
          No orders to track yet
        </h1>
        <p className="text-sm text-muted mt-2">
          Once you place an order, follow every kitchen and delivery update here.
        </p>
        <button
          type="button"
          onClick={() => navigate("menu")}
          className="mt-6 px-6 py-3 min-h-[46px] rounded-xl bg-amber-brand text-near-black text-sm font-bold hover:bg-amber-light cursor-pointer"
        >
          Browse the menu
        </button>
      </div>
    );
  }

  const stageIdx = getStageIndex(order.status);
  const isTerminal = isTerminalOrder(order.status);
  const allowCancel = canCancelOrder(order);
  const allowConfirm = canConfirmReceipt(order);

  function submitCancel() {
    if (!order || !cancelReason) return;
    cancelOrder(order.id, cancelReason);
    setCancelOpen(false);
    setCancelReason("");
  }

  function submitIssue(e: React.FormEvent) {
    e.preventDefault();
    if (!order || issueDescription.trim().length < 5) return;
    reportIssue(order.id, issueCategory, issueDescription);
    setIssueOpen(false);
    setIssueDescription("");
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-16 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate("orders")}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All orders</span>
        </button>

        {!isTerminal && (
          <button
            type="button"
            onClick={() => advanceOrderStatus(order.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl border border-line bg-surface text-xs font-semibold text-ink hover:bg-surface-muted transition-colors cursor-pointer"
            title="Preview the next delivery milestone locally"
          >
            <FastForward className="w-3.5 h-3.5 text-cocoa" />
            <span>Advance status (preview)</span>
          </button>
        )}
      </div>

      {/* Status Header */}
      <div className="p-6 sm:p-8 rounded-2xl bg-cocoa text-white space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <p className="text-xs text-[#FFE4CA] tabular-nums">
              {order.code} · Placed {formatOrderDate(order.createdAt)} at{" "}
              {formatOrderTime(order.createdAt)}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
              {STATUS_LABELS[order.status]}
            </h1>
            {order.cancellationReason && (
              <p className="text-sm text-[#FFE4CA] mt-1">
                Reason: {order.cancellationReason}
              </p>
            )}
          </div>
          <p className="font-display text-2xl font-bold tabular-nums shrink-0">
            {formatEtb(order.totalCents)}
          </p>
        </div>

        {/* Calm Incident Overlay Banner (B12 rule — never replaces true status) */}
        {order.problemFlag && (
          <div
            role="status"
            className="p-4 rounded-xl bg-warning-bg text-warning flex items-center gap-3"
          >
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <div className="text-sm">
              <p className="font-bold">{INCIDENT_BANNER}</p>
              <p className="text-xs mt-0.5 text-ink/80">
                Your order status above remains accurate while our team reviews your report.
              </p>
            </div>
          </div>
        )}

        {/* Horizontal Progress Rail */}
        {order.status !== "CANCELLED" && order.status !== "FAILED" && (
          <div className="grid grid-cols-4 gap-2 pt-2">
            {PROGRESS_STAGES.map((stage, i) => {
              const reached = stageIdx >= i;
              return (
                <div key={stage.key} className="space-y-2">
                  <div
                    className={`h-1.5 rounded-full transition-colors ${
                      reached ? "bg-amber-brand" : "bg-white/25"
                    }`}
                  />
                  <p
                    className={`text-xs font-medium ${
                      reached ? "text-white" : "text-white/60"
                    }`}
                  >
                    {stage.label}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Content Split */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Primary Contextual Action */}
          {(order.status === "PAYMENT_PENDING" || allowConfirm) && (
            <div className="p-5 rounded-2xl bg-surface-warm border border-amber-brand/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-ink">
                  {order.status === "PAYMENT_PENDING"
                    ? "Finish payment to start your order"
                    : "Confirm you received your food"}
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  {order.status === "PAYMENT_PENDING"
                    ? "Upload your Telebirr or CBE receipt so the kitchen can accept it."
                    : "Confirm handover to mark this delivery complete."}
                </p>
              </div>
              {order.status === "PAYMENT_PENDING" ? (
                <button
                  type="button"
                  onClick={() => navigate("payment", { orderId: order.id })}
                  className="px-5 py-2.5 min-h-[44px] rounded-xl bg-amber-brand text-near-black text-sm font-bold whitespace-nowrap hover:bg-amber-light cursor-pointer"
                >
                  Continue to payment
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => confirmReceipt(order.id)}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 min-h-[44px] rounded-xl bg-amber-brand text-near-black text-sm font-bold whitespace-nowrap hover:bg-amber-light cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Confirm receipt</span>
                </button>
              )}
            </div>
          )}

          {/* Route Map */}
          <section className="p-6 rounded-2xl bg-surface border border-line space-y-4">
            <h2 className="font-display text-lg font-bold text-ink">
              Delivery route
            </h2>
            <LocationMap pin={order.dropoff.point} interactive={false} heightClass="h-56" />
            <div className="pt-2 border-t border-line grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-muted">Drop-off address</p>
                <p className="font-medium text-ink mt-0.5">{order.dropoff.address}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Recipient</p>
                <p className="font-medium text-ink mt-0.5">
                  {order.dropoff.contactName} · {order.dropoff.contactPhone}
                </p>
              </div>
            </div>
            {order.driverName && (
              <div className="pt-3 border-t border-line flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-muted">Assigned rider</p>
                  <p className="text-sm font-semibold text-ink mt-0.5">
                    {order.driverName}
                  </p>
                </div>
                {order.driverPhone && (
                  <a
                    href={`tel:${order.driverPhone}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl border border-line bg-canvas text-xs font-semibold text-ink hover:bg-surface-muted"
                  >
                    <Phone className="w-3.5 h-3.5 text-cocoa" />
                    <span>{order.driverPhone}</span>
                  </a>
                )}
              </div>
            )}
          </section>

          {/* Timeline */}
          <section className="p-6 rounded-2xl bg-surface border border-line space-y-4">
            <h2 className="font-display text-lg font-bold text-ink">
              Order timeline
            </h2>
            <ol className="space-y-4">
              {[...order.timeline].reverse().map((event, idx) => (
                <li key={event.id} className="flex items-start gap-4">
                  <span
                    className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${
                      idx === 0 ? "bg-cocoa" : "bg-line"
                    }`}
                    aria-hidden="true"
                  />
                  <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                    <div>
                      <p className="text-sm font-semibold text-ink">{event.label}</p>
                      {event.detail && (
                        <p className="text-xs text-muted mt-0.5">{event.detail}</p>
                      )}
                    </div>
                    <span className="text-xs text-muted tabular-nums whitespace-nowrap shrink-0">
                      {formatOrderTime(event.createdAt)}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* Receipt & Actions Sidebar */}
        <aside className="lg:col-span-5 space-y-6">
          <section className="p-6 rounded-2xl bg-surface border border-line space-y-4">
            <h2 className="font-display text-lg font-bold text-ink">
              Receipt summary
            </h2>
            <ul className="divide-y divide-line">
              {order.lines.map((line) => (
                <li
                  key={line.id}
                  className="py-2.5 flex justify-between gap-4 text-sm"
                >
                  <span className="text-ink min-w-0 truncate">
                    <span className="font-semibold tabular-nums">{line.quantity}×</span>{" "}
                    {line.name}
                  </span>
                  <span className="tabular-nums text-ink shrink-0">
                    {formatEtb(line.priceCents * line.quantity)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="pt-3 border-t border-line space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Food subtotal</span>
                <span className="tabular-nums">{formatEtb(order.subtotalCents)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">
                  Delivery ({order.distanceKm.toFixed(1)} km)
                </span>
                <span className="tabular-nums">{formatEtb(order.deliveryFeeCents)}</span>
              </div>
              <div className="pt-2 border-t border-line flex justify-between font-bold text-ink">
                <span>Total</span>
                <span className="tabular-nums">{formatEtb(order.totalCents)}</span>
              </div>
            </div>

            {order.paymentProof && (
              <div className="pt-3 border-t border-line text-xs text-muted space-y-1">
                <p>
                  Payment:{" "}
                  <span className="font-semibold text-ink">
                    {order.paymentProof.method === "TELEBIRR" ? "Telebirr" : "CBE"}
                  </span>{" "}
                  · Ref{" "}
                  <span className="font-mono text-ink">
                    {order.paymentProof.reference}
                  </span>
                </p>
                <p>Receipt file: {order.paymentProof.receiptName}</p>
              </div>
            )}

            {order.customerNote && (
              <div className="pt-3 border-t border-line text-xs text-muted">
                <p className="font-semibold text-ink">Kitchen note</p>
                <p className="mt-0.5">{order.customerNote}</p>
              </div>
            )}
          </section>

          {/* Actions */}
          <div className="flex flex-col gap-3">
            {isTerminal && (
              <button
                type="button"
                onClick={() => reorderIntoCart(order)}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-amber-brand text-near-black text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-amber-light cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reorder these items</span>
              </button>
            )}

            {!order.status.includes("CANCELLED") && (
              <button
                type="button"
                onClick={() => setIssueOpen(true)}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-line bg-surface text-sm font-semibold text-ink inline-flex items-center justify-center gap-2 hover:bg-surface-muted cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4 text-warning" />
                <span>Report an issue</span>
              </button>
            )}

            {allowCancel && (
              <button
                type="button"
                onClick={() => setCancelOpen(true)}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-danger/30 bg-danger-bg text-sm font-semibold text-danger hover:bg-danger/10 cursor-pointer"
              >
                Cancel order
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* Cancel Order Modal */}
      {cancelOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Cancel order"
        >
          <div
            className="absolute inset-0 bg-near-black/45 backdrop-blur-[2px]"
            onClick={() => setCancelOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-surface rounded-2xl p-6 shadow-2xl space-y-5 animate-sheet-in">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-ink">
                  Why are you cancelling?
                </h2>
                <p className="text-xs text-muted mt-1">
                  Order {order.code} can be cancelled before rider pickup.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCancelOpen(false)}
                aria-label="Close"
                className="w-9 h-9 rounded-full flex items-center justify-center text-muted hover:bg-surface-muted cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              {CANCEL_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => setCancelReason(reason)}
                  className={`w-full text-left px-4 py-3 min-h-[44px] rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                    cancelReason === reason
                      ? "border-cocoa bg-surface-warm text-ink"
                      : "border-line bg-canvas text-ink hover:bg-surface-muted"
                  }`}
                >
                  {reason}
                </button>
              ))}
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setCancelOpen(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-line bg-surface text-sm font-semibold text-ink hover:bg-surface-muted cursor-pointer"
              >
                Keep order
              </button>
              <button
                type="button"
                disabled={!cancelReason}
                onClick={submitCancel}
                className="flex-1 min-h-[44px] rounded-xl bg-danger text-white text-sm font-semibold disabled:opacity-45 hover:bg-danger/90 cursor-pointer"
              >
                Confirm cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Issue Modal (fixes FAQ dead-end from repo!) */}
      {issueOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Report an issue"
        >
          <div
            className="absolute inset-0 bg-near-black/45 backdrop-blur-[2px]"
            onClick={() => setIssueOpen(false)}
          />
          <form
            onSubmit={submitIssue}
            className="relative z-10 w-full max-w-md bg-surface rounded-2xl p-6 shadow-2xl space-y-4 animate-sheet-in"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-ink">
                  Report an issue
                </h2>
                <p className="text-xs text-muted mt-1">
                  Attached to {order.code} and sent to Go Foodie support.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIssueOpen(false)}
                aria-label="Close"
                className="w-9 h-9 rounded-full flex items-center justify-center text-muted hover:bg-surface-muted cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label
                htmlFor="issue-category"
                className="block text-xs font-semibold text-ink mb-1.5"
              >
                Issue type
              </label>
              <select
                id="issue-category"
                value={issueCategory}
                onChange={(e) => setIssueCategory(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-line bg-canvas text-sm text-ink focus:outline-none focus:ring-2 focus:ring-amber-brand/60"
              >
                {ISSUE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="issue-desc"
                className="block text-xs font-semibold text-ink mb-1.5"
              >
                Describe what happened
              </label>
              <textarea
                id="issue-desc"
                rows={4}
                required
                minLength={5}
                value={issueDescription}
                onChange={(e) => setIssueDescription(e.target.value)}
                placeholder="Share a quick detail so support can help faster."
                className="w-full p-3 rounded-xl border border-line bg-canvas text-sm text-ink focus:outline-none focus:ring-2 focus:ring-amber-brand/60 resize-none"
              />
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setIssueOpen(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-line bg-surface text-sm font-semibold text-ink hover:bg-surface-muted cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={issueDescription.trim().length < 5}
                className="flex-1 min-h-[44px] rounded-xl bg-cocoa text-white text-sm font-semibold disabled:opacity-45 hover:bg-cocoa-deep cursor-pointer"
              >
                Send report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
