import { ArrowLeft, MapPin } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useStore } from "../context/StoreContext";
import { formatEtb, KITCHEN_INFO } from "../data/menu";
import type { GeoPoint } from "../types";
import {
  computeEtaMinutes,
  computeRoadDistanceKm,
  estimateDeliveryFeeCents,
  isValidPhone,
  newIdempotencyKey,
  validateName,
} from "../utils/delivery";
import { LocationMap } from "./LocationMap";

export function CheckoutView() {
  const {
    cart,
    cartCount,
    cartSubtotalCents,
    profile,
    addresses,
    navigate,
    createOrder,
  } = useStore();

  const defaultAddr = useMemo(
    () => addresses.find((a) => a.isDefault) ?? addresses[0] ?? null,
    [addresses],
  );

  const [selectedAddressId, setSelectedAddressId] = useState<string | "custom">(
    defaultAddr?.id ?? "custom",
  );
  const [customAddress, setCustomAddress] = useState("");
  const [pin, setPin] = useState<GeoPoint | null>(defaultAddr?.point ?? null);
  const [contactName, setContactName] = useState(profile.name);
  const [contactPhone, setContactPhone] = useState(profile.phone);
  const [customerNote, setCustomerNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // One idempotency key per logical checkout session — prevents duplicate orders on retry
  const idempotencyKeyRef = useRef(newIdempotencyKey());

  const activeAddressText =
    selectedAddressId !== "custom"
      ? (addresses.find((a) => a.id === selectedAddressId)?.address ?? "")
      : customAddress.trim();

  const activeAddressLabel =
    selectedAddressId !== "custom"
      ? addresses.find((a) => a.id === selectedAddressId)?.label
      : undefined;

  const roadKm = pin ? computeRoadDistanceKm(pin) : null;
  const etaMin = roadKm !== null ? computeEtaMinutes(roadKm) : null;
  const deliveryFeeCents = roadKm !== null ? estimateDeliveryFeeCents(roadKm) : 0;
  const totalCents = cartSubtotalCents + deliveryFeeCents;

  if (cartCount === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-ink">
          Your bag is empty
        </h1>
        <p className="text-sm text-muted mt-2">
          Add dishes from the Go Foodie menu before heading to checkout.
        </p>
        <button
          type="button"
          onClick={() => navigate("menu")}
          className="mt-6 px-6 py-3 min-h-[46px] rounded-xl bg-amber-brand text-near-black text-sm font-bold hover:bg-amber-light transition-colors cursor-pointer"
        >
          Browse the menu
        </button>
      </div>
    );
  }

  function selectSavedAddress(id: string) {
    const found = addresses.find((a) => a.id === id);
    if (!found) return;
    setSelectedAddressId(found.id);
    setPin(found.point);
    setError(null);
  }

  function handleSelectMapPin(point: GeoPoint, suggestedAddress?: string) {
    setPin(point);
    setSelectedAddressId("custom");
    if (suggestedAddress) {
      setCustomAddress(suggestedAddress);
    } else if (!customAddress.trim()) {
      setCustomAddress(`Pinned location (${point.lat.toFixed(4)}, ${point.lng.toFixed(4)})`);
    }
    setError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const nameErr = validateName(contactName);
    if (nameErr) {
      setError(nameErr);
      return;
    }
    if (!isValidPhone(contactPhone)) {
      setError("Enter a valid Ethiopian phone number (e.g. 0912345678 or +251912345678).");
      return;
    }
    if (!pin) {
      setError("Set your delivery pin on the map or choose a saved address.");
      return;
    }
    if (activeAddressText.trim().length < 5) {
      setError("Enter a clear street address or landmark for your rider.");
      return;
    }

    setSubmitting(true);
    setError(null);
    const created = createOrder({
      dropoff: {
        label: activeAddressLabel,
        address: activeAddressText.trim(),
        contactName: contactName.trim(),
        contactPhone: contactPhone.trim(),
        point: pin,
      },
      customerNote,
      idempotencyKey: idempotencyKeyRef.current,
    });
    idempotencyKeyRef.current = newIdempotencyKey();
    navigate("payment", { orderId: created.id });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-16">
      <button
        type="button"
        onClick={() => navigate("menu")}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to menu</span>
      </button>

      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-ink tracking-tight">
          Review &amp; delivery details
        </h1>
        <p className="text-sm text-muted mt-1">
          Confirm your contact info, drop-off pin, and exact order total before paying.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-8">
          {/* Contact Details (inline editable — never dead-ends new users) */}
          <section className="p-6 rounded-2xl bg-surface border border-line space-y-4">
            <h2 className="font-display text-lg font-bold text-ink">
              Delivery contact
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="checkout-name"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Full name
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  value={contactName}
                  onChange={(e) => {
                    setContactName(e.target.value);
                    setError(null);
                  }}
                  placeholder="Your full name"
                  className="w-full h-11 px-3.5 rounded-xl border border-line bg-canvas text-sm text-ink focus:outline-none focus:ring-2 focus:ring-amber-brand/60 focus:border-cocoa"
                />
              </div>
              <div>
                <label
                  htmlFor="checkout-phone"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Phone number
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => {
                    setContactPhone(e.target.value);
                    setError(null);
                  }}
                  placeholder="09xxxxxxxx"
                  className="w-full h-11 px-3.5 rounded-xl border border-line bg-canvas text-sm text-ink focus:outline-none focus:ring-2 focus:ring-amber-brand/60 focus:border-cocoa"
                />
              </div>
            </div>
          </section>

          {/* Delivery Location & Interactive Map */}
          <section className="p-6 rounded-2xl bg-surface border border-line space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-ink">
                Drop-off location
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Pick a saved address or tap the map directly. No fallback coordinates are ever guessed.
              </p>
            </div>

            {addresses.length > 0 && (
              <div className="grid sm:grid-cols-2 gap-3">
                {addresses.map((addr) => {
                  const selected = selectedAddressId === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => selectSavedAddress(addr.id)}
                      className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        selected
                          ? "border-cocoa bg-surface-warm/60"
                          : "border-line bg-canvas hover:bg-surface-muted"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                        <MapPin className="w-3.5 h-3.5 text-cocoa shrink-0" />
                        <span>{addr.label}</span>
                      </div>
                      <p className="text-xs text-muted mt-1 line-clamp-2">
                        {addr.address}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            <LocationMap pin={pin} onSelectPin={handleSelectMapPin} interactive />

            <div>
              <label
                htmlFor="checkout-address"
                className="block text-xs font-semibold text-ink mb-1.5"
              >
                Street address / landmark
              </label>
              <input
                id="checkout-address"
                type="text"
                value={activeAddressText}
                onChange={(e) => {
                  setSelectedAddressId("custom");
                  setCustomAddress(e.target.value);
                  setError(null);
                }}
                placeholder="Building name, floor, or nearby landmark"
                className="w-full h-11 px-3.5 rounded-xl border border-line bg-canvas text-sm text-ink focus:outline-none focus:ring-2 focus:ring-amber-brand/60 focus:border-cocoa"
              />
            </div>
          </section>

          {/* Kitchen Note */}
          <section className="p-6 rounded-2xl bg-surface border border-line space-y-3">
            <label
              htmlFor="checkout-note"
              className="block font-display text-lg font-bold text-ink"
            >
              Kitchen or rider note <span className="text-sm font-normal text-muted">(optional)</span>
            </label>
            <textarea
              id="checkout-note"
              value={customerNote}
              onChange={(e) => setCustomerNote(e.target.value)}
              rows={3}
              maxLength={500}
              placeholder="Allergies, spice preference, or gate instructions"
              className="w-full p-3.5 rounded-xl border border-line bg-canvas text-sm text-ink focus:outline-none focus:ring-2 focus:ring-amber-brand/60 focus:border-cocoa resize-none"
            />
          </section>
        </div>

        {/* Sticky Order Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 p-6 rounded-2xl bg-surface border border-line space-y-5">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">
              Order summary
            </h2>
            <p className="text-xs text-muted mt-0.5">
              {KITCHEN_INFO.name} · {cartCount} {cartCount === 1 ? "item" : "items"}
            </p>
          </div>

          <ul className="divide-y divide-line max-h-64 overflow-y-auto">
            {cart.map((line) => (
              <li
                key={line.id}
                className="py-3 flex items-center justify-between gap-4 text-sm"
              >
                <span className="text-ink min-w-0 truncate">
                  <span className="font-semibold tabular-nums">{line.quantity}×</span>{" "}
                  {line.name}
                </span>
                <span className="font-medium text-ink tabular-nums shrink-0">
                  {formatEtb(line.priceCents * line.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="pt-4 border-t border-line space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Food subtotal</span>
              <span className="tabular-nums text-ink">{formatEtb(cartSubtotalCents)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">
                Delivery fee{roadKm !== null ? ` (${roadKm.toFixed(1)} km)` : ""}
              </span>
              <span className="tabular-nums text-ink">
                {pin ? formatEtb(deliveryFeeCents) : "Select pin"}
              </span>
            </div>
            {etaMin !== null && (
              <div className="flex justify-between text-xs text-muted">
                <span>Estimated arrival</span>
                <span className="tabular-nums">~{etaMin} min after pickup</span>
              </div>
            )}
            <div className="pt-3 mt-2 border-t border-line flex justify-between items-baseline">
              <span className="font-bold text-ink">Total to pay</span>
              <span className="font-display text-2xl font-bold text-ink tabular-nums">
                {formatEtb(totalCents)}
              </span>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-danger-bg text-danger text-xs font-medium"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-amber-brand text-near-black text-sm font-bold hover:bg-amber-light active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer"
          >
            {submitting
              ? "Creating order…"
              : `Place order & continue to payment · ${formatEtb(totalCents)}`}
          </button>

          <p className="text-xs text-muted text-center">
            Next step: transfer via Telebirr or CBE and upload your receipt screenshot.
          </p>
        </aside>
      </form>
    </div>
  );
}
