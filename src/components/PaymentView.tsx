import { ArrowLeft, Check, Copy, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import { useStore } from "../context/StoreContext";
import { formatEtb, PAYMENT_ACCOUNTS } from "../data/menu";
import type { PaymentMethod } from "../types";
import { ALLOWED_RECEIPT_TYPES, MAX_RECEIPT_BYTES } from "../utils/delivery";

export function PaymentView() {
  const { orders, activeOrderId, navigate, submitPaymentProof, showToast } = useStore();

  const order = orders.find((o) => o.id === activeOrderId) ?? null;

  const [method, setMethod] = useState<PaymentMethod>(
    order?.paymentProof?.method ?? "TELEBIRR",
  );
  const [reference, setReference] = useState(order?.paymentProof?.reference ?? "");
  const [receiptName, setReceiptName] = useState(order?.paymentProof?.receiptName ?? "");
  const [receiptSize, setReceiptSize] = useState(order?.paymentProof?.receiptSizeBytes ?? 0);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState(
    order?.paymentProof?.receiptPreviewUrl ?? "",
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-ink">
          No order selected
        </h1>
        <p className="text-sm text-muted mt-2">
          Place an order from checkout first, or pick a pending order from your Orders tab.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate("orders")}
            className="px-5 py-2.5 min-h-[44px] rounded-xl border border-line bg-surface text-sm font-semibold text-ink hover:bg-surface-muted cursor-pointer"
          >
            View orders
          </button>
          <button
            type="button"
            onClick={() => navigate("menu")}
            className="px-5 py-2.5 min-h-[44px] rounded-xl bg-amber-brand text-near-black text-sm font-bold hover:bg-amber-light cursor-pointer"
          >
            Browse menu
          </button>
        </div>
      </div>
    );
  }

  async function handleCopy(id: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      showToast("Account number copied", "success");
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
    } catch {
      showToast("Select and copy the number manually");
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!ALLOWED_RECEIPT_TYPES.has(file.type)) {
      setError("Please upload a JPEG, PNG, or WebP receipt image.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_RECEIPT_BYTES) {
      setError("Receipt image must be under 5 MB.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    setReceiptFile(file);
    reader.onload = () => {
      setReceiptName(file.name);
      setReceiptSize(file.size);
      setReceiptPreview(typeof reader.result === "string" ? reader.result : "");
    };
    reader.onerror = () => {
      setError("Could not read that file. Please try another image.");
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!order || submitting) return;

    const cleanRef = reference.trim();
    if (cleanRef.length < 3) {
      setError("Enter the transaction or reference number from your receipt.");
      return;
    }
    if (!receiptName || !receiptFile) {
      setError("Attach a screenshot or photo of your payment receipt.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await submitPaymentProof({
        orderId: order.id,
        method,
        reference: cleanRef,
        receiptName,
        receiptSizeBytes: receiptSize,
        receiptPreviewUrl: receiptPreview,
        receiptFile,
      });
      navigate("tracking", { orderId: order.id });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to submit payment proof. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const canSubmit = reference.trim().length >= 3 && Boolean(receiptName) && Boolean(receiptFile) && !submitting;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-16 space-y-8">
      <button
        type="button"
        onClick={() => navigate("tracking", { orderId: order.id })}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to order {order.code}</span>
      </button>

      {/* Authoritative Order Amount Header */}
      <div className="p-6 sm:p-7 rounded-2xl bg-cocoa text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#FFE4CA] font-medium">
            Order {order.code} · {order.lines.length} {order.lines.length === 1 ? "item" : "items"}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
            Transfer exact total
          </h1>
          <p className="text-sm text-white/80 mt-1">
            Send your transfer, then upload your receipt screenshot for kitchen confirmation.
          </p>
        </div>
        <div className="sm:text-right shrink-0">
          <p className="text-xs text-[#FFE4CA]">Amount due</p>
          <p className="font-display text-3xl font-bold tabular-nums mt-0.5">
            {formatEtb(order.totalCents)}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Method Selection */}
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-ink">
            1. Choose payment method
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {PAYMENT_ACCOUNTS.map((acct) => {
              const selected = method === acct.id;
              const isCopied = copiedId === acct.id;
              return (
                <div
                  key={acct.id}
                  onClick={() => setMethod(acct.id)}
                  role="radio"
                  aria-checked={selected}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setMethod(acct.id);
                    }
                  }}
                  className={`p-5 rounded-2xl border-2 transition-colors cursor-pointer space-y-3 ${
                    selected
                      ? "border-cocoa bg-surface-warm/50"
                      : "border-line bg-surface hover:bg-surface-muted/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-ink">
                        {acct.title}
                      </h3>
                      <p className="text-xs text-muted mt-0.5">{acct.accountName}</p>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center ${
                        selected ? "border-cocoa bg-cocoa" : "border-line bg-white"
                      }`}
                    >
                      {selected && <Check className="w-3 h-3 text-white" />}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-line">
                    <span className="font-mono text-base font-bold text-ink tabular-nums select-all">
                      {acct.accountNumber}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleCopy(acct.id, acct.accountNumber);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] rounded-lg bg-surface border border-line text-xs font-semibold text-cocoa hover:bg-surface-warm transition-colors cursor-pointer"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-success" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Reference Input */}
        <section className="p-6 rounded-2xl bg-surface border border-line space-y-3">
          <label
            htmlFor="payment-ref"
            className="block font-display text-lg font-bold text-ink"
          >
            2. Enter transaction reference
          </label>
          <input
            id="payment-ref"
            type="text"
            value={reference}
            onChange={(e) => {
              setReference(e.target.value);
              setError(null);
            }}
            placeholder="e.g. TLB8429104 or FT2501..."
            className="w-full h-12 px-4 rounded-xl border border-line bg-canvas text-sm text-ink font-mono uppercase tracking-wide placeholder:normal-case placeholder:font-sans placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-amber-brand/60 focus:border-cocoa"
          />
          <p className="text-xs text-muted">
            Copy the exact transaction ID shown in your Telebirr SMS or CBE receipt.
          </p>
        </section>

        {/* Receipt Screenshot Upload */}
        <section className="p-6 rounded-2xl bg-surface border border-line space-y-4">
          <h2 className="font-display text-lg font-bold text-ink">
            3. Attach payment receipt
          </h2>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />

          {!receiptName ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full p-8 rounded-2xl border-2 border-dashed border-line bg-canvas hover:border-cocoa/50 hover:bg-surface-warm/40 transition-colors flex flex-col items-center justify-center text-center gap-2 cursor-pointer"
            >
              <Upload className="w-6 h-6 text-cocoa" />
              <span className="text-sm font-semibold text-ink">
                Choose receipt screenshot
              </span>
              <span className="text-xs text-muted">
                JPEG, PNG, or WebP · max 5 MB
              </span>
            </button>
          ) : (
            <div className="p-4 rounded-2xl border border-success bg-success-bg/60 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink truncate">
                    {receiptName}
                  </p>
                  <p className="text-xs text-muted tabular-nums">
                    {(receiptSize / 1024).toFixed(0)} KB · Ready to submit
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 min-h-[36px] rounded-lg bg-surface border border-line text-xs font-semibold text-ink hover:bg-surface-muted cursor-pointer"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReceiptName("");
                      setReceiptSize(0);
                      setReceiptPreview("");
                    }}
                    aria-label="Remove receipt"
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-muted hover:text-danger hover:bg-danger-bg cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {receiptPreview && (
                <img
                  src={receiptPreview}
                  alt="Uploaded payment receipt preview"
                  className="w-full max-h-64 object-contain rounded-xl bg-surface border border-line"
                />
              )}
            </div>
          )}
        </section>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-danger-bg text-danger text-sm font-medium"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full min-h-[52px] px-6 py-3 rounded-xl bg-amber-brand text-near-black text-sm font-bold hover:bg-amber-light active:scale-[0.99] transition-all disabled:opacity-45 cursor-pointer"
        >
          {submitting ? "Submitting…" : "Submit payment for review"}
        </button>
      </form>
    </div>
  );
}
