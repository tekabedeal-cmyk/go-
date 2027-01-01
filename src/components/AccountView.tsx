import { Check, ChevronDown, LogOut, MapPin, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useStore } from "../context/StoreContext";
import { KITCHEN_INFO } from "../data/menu";
import type { GeoPoint } from "../types";
import {
  CUSTOMER_FAQ,
  getInitials,
  isValidPhone,
  validateName,
} from "../utils/delivery";
import { LocationMap } from "./LocationMap";

export function AccountView() {
  const {
    profile,
    addresses,
    requestSignInCode,
    signIn,
    updateProfile,
    signOut,
    addAddress,
    deleteAddress,
    setDefaultAddress,
  } = useStore();

  // Sign-in form
  const [loginPhone, setLoginPhone] = useState(profile.phone);
  const [loginName, setLoginName] = useState(profile.name);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [otpRequested, setOtpRequested] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);

  // Edit profile name
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(profile.name);
  const [nameError, setNameError] = useState<string | null>(null);

  // Add address form
  const [addingAddress, setAddingAddress] = useState(false);
  const [addrLabel, setAddrLabel] = useState("");
  const [addrText, setAddrText] = useState("");
  const [addrPin, setAddrPin] = useState<GeoPoint | null>(null);
  const [addrError, setAddrError] = useState<string | null>(null);

  // FAQ accordion
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    if (!isValidPhone(loginPhone)) {
      setLoginError("Enter a valid phone number (e.g. 0912345678).");
      return;
    }
    if (loginName.trim()) {
      const err = validateName(loginName);
      if (err) {
        setLoginError(err);
        return;
      }
    }
    if (otpRequested && !/^\d{6}$/.test(otpCode.trim())) {
      setLoginError("Enter the 6-digit code sent to your phone.");
      return;
    }
    setLoginError(null);
    setLoginBusy(true);
    try {
      if (otpRequested) {
        await signIn(loginPhone, otpCode, loginName);
      } else {
        await requestSignInCode(loginPhone);
        setOtpRequested(true);
      }
    } catch (cause) {
      setLoginError(cause instanceof Error ? cause.message : "Unable to sign in. Please try again.");
    } finally {
      setLoginBusy(false);
    }
  }

  function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    const err = validateName(draftName);
    if (err) {
      setNameError(err);
      return;
    }
    setNameError(null);
    updateProfile(draftName);
    setEditingName(false);
  }

  function handleCreateAddress(e: React.FormEvent) {
    e.preventDefault();
    if (addrLabel.trim().length < 2) {
      setAddrError("Give this address a short label (e.g. Home or Office).");
      return;
    }
    if (!addrPin) {
      setAddrError("Choose a neighborhood or tap the map to set the pin.");
      return;
    }
    if (addrText.trim().length < 5) {
      setAddrError("Add a street name or nearby landmark.");
      return;
    }
    addAddress({
      label: addrLabel.trim(),
      address: addrText.trim(),
      point: addrPin,
      isDefault: addresses.length === 0,
    });
    setAddrLabel("");
    setAddrText("");
    setAddrPin(null);
    setAddrError(null);
    setAddingAddress(false);
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-24 md:pb-16 space-y-10">
      <div className="border-b border-line pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
          Account &amp; Help
        </h1>
        <p className="text-sm text-muted mt-1">
          Manage your profile, saved delivery addresses, and order support questions.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-8">
          {/* Profile / Sign In Card */}
          {!profile.signedIn ? (
            <section className="p-6 rounded-2xl bg-surface border border-line space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-ink">
                  Sign in to Go Foodie
                </h2>
                <p className="text-sm text-muted mt-1">
                  We’ll send a one-time code to verify your phone before connecting your orders to Go Foodie.
                </p>
              </div>
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="acct-name"
                      className="block text-xs font-semibold text-ink mb-1.5"
                    >
                      Your name
                    </label>
                    <input
                      id="acct-name"
                      type="text"
                      value={loginName}
                      onChange={(e) => {
                        setLoginName(e.target.value);
                        setLoginError(null);
                      }}
                      placeholder="Full name"
                      className="w-full h-11 px-3.5 rounded-xl border border-line bg-canvas text-sm text-ink focus:outline-none focus:ring-2 focus:ring-amber-brand/60"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="acct-phone"
                      className="block text-xs font-semibold text-ink mb-1.5"
                    >
                      Phone number
                    </label>
                    <input
                      id="acct-phone"
                      type="tel"
                      value={loginPhone}
                      onChange={(e) => {
                        setLoginPhone(e.target.value);
                        setLoginError(null);
                      }}
                      placeholder="09xxxxxxxx"
                      className="w-full h-11 px-3.5 rounded-xl border border-line bg-canvas text-sm text-ink focus:outline-none focus:ring-2 focus:ring-amber-brand/60"
                    />
                  </div>
                </div>
                {otpRequested && (
                  <div>
                    <label htmlFor="acct-otp" className="block text-xs font-semibold text-ink mb-1.5">Verification code</label>
                    <input
                      id="acct-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => { setOtpCode(e.target.value.replace(/\D/g, "")); setLoginError(null); }}
                      placeholder="6-digit code"
                      className="w-full h-11 px-3.5 rounded-xl border border-line bg-canvas text-sm text-ink focus:outline-none focus:ring-2 focus:ring-amber-brand/60"
                    />
                  </div>
                )}
                {loginError && (
                  <p className="text-xs font-medium text-danger">{loginError}</p>
                )}
                <button
                  type="submit"
                  disabled={loginBusy}
                  className="px-6 py-2.5 min-h-[44px] rounded-xl bg-amber-brand text-near-black text-sm font-bold hover:bg-amber-light transition-colors cursor-pointer"
                >
                  {loginBusy ? "Please wait…" : otpRequested ? "Verify & sign in" : "Send verification code"}
                </button>
                {otpRequested && !loginBusy && (
                  <button type="button" onClick={() => { setOtpRequested(false); setOtpCode(""); setLoginError(null); }} className="ml-3 text-sm font-semibold text-cocoa underline underline-offset-2">
                    Change phone number
                  </button>
                )}
              </form>
            </section>
          ) : (
            <section className="p-6 rounded-2xl bg-surface border border-line space-y-5">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-cocoa text-white font-display text-xl font-bold flex items-center justify-center shrink-0">
                  {getInitials(profile.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-xl font-bold text-ink truncate">
                    {profile.name || "Go Foodie Customer"}
                  </h2>
                  <p className="text-sm text-muted tabular-nums">{profile.phone}</p>
                </div>
              </div>

              {editingName ? (
                <form onSubmit={handleSaveName} className="space-y-3 pt-4 border-t border-line">
                  <label
                    htmlFor="edit-name"
                    className="block text-xs font-semibold text-ink"
                  >
                    Display name
                  </label>
                  <input
                    id="edit-name"
                    type="text"
                    value={draftName}
                    onChange={(e) => {
                      setDraftName(e.target.value);
                      setNameError(null);
                    }}
                    className="w-full h-11 px-3.5 rounded-xl border border-line bg-canvas text-sm text-ink focus:outline-none focus:ring-2 focus:ring-amber-brand/60"
                  />
                  {nameError && (
                    <p className="text-xs text-danger font-medium">{nameError}</p>
                  )}
                  <div className="flex items-center gap-3">
                    <button
                      type="submit"
                      className="px-4 py-2 min-h-[40px] rounded-xl bg-amber-brand text-near-black text-sm font-bold hover:bg-amber-light cursor-pointer"
                    >
                      Save name
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingName(false);
                        setNameError(null);
                      }}
                      className="text-sm font-medium text-muted hover:text-ink cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(profile.name);
                      setEditingName(true);
                    }}
                    className="px-4 py-2 min-h-[40px] rounded-xl border border-line bg-canvas text-sm font-semibold text-ink hover:bg-surface-muted cursor-pointer"
                  >
                    Edit name
                  </button>
                  <button
                    type="button"
                    onClick={signOut}
                    className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-sm font-semibold text-danger hover:bg-danger-bg cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
              <p className="text-xs text-muted">
                Signing out clears your active bag so nothing carries over between accounts.
              </p>
            </section>
          )}

          {/* Saved Addresses CRUD */}
          <section className="p-6 rounded-2xl bg-surface border border-line space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-ink">
                  Saved addresses
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  One-tap drop-off pins ready for checkout.
                </p>
              </div>
              {!addingAddress && (
                <button
                  type="button"
                  onClick={() => setAddingAddress(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-surface-warm text-cocoa text-xs font-bold hover:bg-amber-brand hover:text-near-black transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add address</span>
                </button>
              )}
            </div>

            {addingAddress && (
              <form
                onSubmit={handleCreateAddress}
                className="p-4 rounded-xl bg-canvas border border-line space-y-4"
              >
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="new-addr-label"
                      className="block text-xs font-semibold text-ink mb-1"
                    >
                      Label
                    </label>
                    <input
                      id="new-addr-label"
                      type="text"
                      value={addrLabel}
                      onChange={(e) => {
                        setAddrLabel(e.target.value);
                        setAddrError(null);
                      }}
                      placeholder="Home, Office, etc."
                      className="w-full h-10 px-3 rounded-lg border border-line bg-surface text-sm text-ink focus:outline-none focus:ring-2 focus:ring-amber-brand/60"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="new-addr-text"
                      className="block text-xs font-semibold text-ink mb-1"
                    >
                      Street / landmark
                    </label>
                    <input
                      id="new-addr-text"
                      type="text"
                      value={addrText}
                      onChange={(e) => {
                        setAddrText(e.target.value);
                        setAddrError(null);
                      }}
                      placeholder="Building or nearby landmark"
                      className="w-full h-10 px-3 rounded-lg border border-line bg-surface text-sm text-ink focus:outline-none focus:ring-2 focus:ring-amber-brand/60"
                    />
                  </div>
                </div>

                <LocationMap
                  pin={addrPin}
                  heightClass="h-48"
                  onSelectPin={(point, suggested) => {
                    setAddrPin(point);
                    if (suggested && !addrText.trim()) setAddrText(suggested);
                    setAddrError(null);
                  }}
                />

                {addrError && (
                  <p className="text-xs font-medium text-danger">{addrError}</p>
                )}

                <div className="flex gap-3">
                  <button
                    type="submit"
                    className="px-4 py-2 min-h-[40px] rounded-xl bg-cocoa text-white text-xs font-semibold hover:bg-cocoa-deep cursor-pointer"
                  >
                    Save address
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingAddress(false);
                      setAddrError(null);
                    }}
                    className="text-xs font-medium text-muted hover:text-ink cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="divide-y divide-line">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="py-4 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                      <MapPin className="w-4 h-4 text-cocoa shrink-0" />
                      <span>{addr.label}</span>
                      {addr.isDefault && (
                        <span className="text-xs font-medium text-success">
                          · Default
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted mt-1">{addr.address}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => setDefaultAddress(addr.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-lg border border-line text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>Default</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteAddress(addr.id)}
                      aria-label={`Remove ${addr.label}`}
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-muted hover:text-danger hover:bg-danger-bg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Help & FAQ Sidebar (fixed accurate copy!) */}
        <aside className="lg:col-span-5 space-y-6">
          <section className="p-6 rounded-2xl bg-surface border border-line space-y-4">
            <h2 className="font-display text-xl font-bold text-ink">
              Frequently asked questions
            </h2>
            <div className="divide-y divide-line">
              {CUSTOMER_FAQ.map((entry, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={entry.question} className="py-3">
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenFaq(open ? null : idx)}
                      className="w-full text-left flex items-center justify-between gap-3 py-1 cursor-pointer"
                    >
                      <span className="text-sm font-semibold text-ink">
                        {entry.question}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-muted shrink-0 transition-transform ${
                          open ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {open && (
                      <p className="text-xs text-muted leading-relaxed pt-2 pr-6">
                        {entry.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="p-6 rounded-2xl bg-surface border border-line space-y-2 text-sm">
            <h2 className="font-display text-lg font-bold text-ink">
              {KITCHEN_INFO.name}
            </h2>
            <p className="text-muted">{KITCHEN_INFO.address}</p>
            <p className="text-muted">{KITCHEN_INFO.hours}</p>
            <p className="text-muted tabular-nums">{KITCHEN_INFO.phone}</p>
            <a
              href={KITCHEN_INFO.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-block pt-2 text-xs font-semibold text-cocoa hover:underline"
            >
              Open in Google Maps
            </a>
          </section>
        </aside>
      </div>
    </div>
  );
}
