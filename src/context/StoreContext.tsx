import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { KITCHEN_INFO, type MenuItem } from "../data/menu";
import type {
  AppView,
  CartLine,
  CustomerProfile,
  GeoPoint,
  IssueReport,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  SavedAddress,
} from "../types";
import {
  AREA_PRESETS,
  computeRoadDistanceKm,
  estimateDeliveryFeeCents,
  generateOrderCode,
  getNextSimulatedStatus,
  isTerminalOrder,
  newIdempotencyKey,
  normalizePhone,
  STATUS_LABELS,
} from "../utils/delivery";

const STORAGE_KEY = "gofoodie.customer.v1";

interface PersistedState {
  profile: CustomerProfile;
  addresses: SavedAddress[];
  cart: CartLine[];
  orders: OrderRecord[];
}

const DEFAULT_ADDRESSES: SavedAddress[] = [
  {
    id: "addr-kaliti",
    label: "Kaliti Home",
    address: AREA_PRESETS[0]!.address,
    landmark: "Near Total Roundabout",
    point: AREA_PRESETS[0]!.point,
    isDefault: true,
  },
  {
    id: "addr-saris",
    label: "Saris Office",
    address: AREA_PRESETS[2]!.address,
    landmark: "Second floor, glass building",
    point: AREA_PRESETS[2]!.point,
  },
];

const DEFAULT_PROFILE: CustomerProfile = {
  name: "",
  phone: "",
  signedIn: false,
};

const SEEDED_COMPLETED_ORDER: OrderRecord = {
  id: "ord-sample-past",
  code: "GF-4821",
  idempotencyKey: "seed-gf-4821",
  status: "COMPLETED",
  paymentStatus: "APPROVED",
  paymentReviewNote: null,
  problemFlag: false,
  lines: [
    {
      id: "traditional-chekena-tibs",
      name: "Chekena Tibs",
      categoryLabel: "Traditional",
      priceCents: 60000,
      quantity: 1,
      imageUrl: "/src/assets/images/dish_traditional_combo_1798813767462.jpg",
    },
    {
      id: "burger-go-foodie-burger",
      name: "Go Foodie Burger",
      categoryLabel: "Burgers",
      priceCents: 80000,
      quantity: 1,
      imageUrl: "/src/assets/images/dish_signature_burger_1798813768867.jpg",
    },
  ],
  subtotalCents: 140000,
  deliveryFeeCents: 11000,
  totalCents: 151000,
  distanceKm: 1.7,
  dropoff: {
    label: "Kaliti Home",
    address: "Kaliti Total Roundabout, Addis Ababa",
    contactName: "Sample Order",
    contactPhone: "+251900000000",
    point: { lat: 8.8825, lng: 38.8092 },
  },
  customerNote: "Extra berbere on the side, please.",
  paymentProof: {
    method: "TELEBIRR",
    reference: "TLB8429104",
    receiptName: "telebirr-receipt.jpg",
    receiptSizeBytes: 184320,
    receiptPreviewUrl: "",
    submittedAt: "2026-12-28T10:12:00.000Z",
  },
  timeline: [
    {
      id: "ev-seed-1",
      status: "PAYMENT_PENDING",
      label: STATUS_LABELS.PAYMENT_PENDING,
      createdAt: "2026-12-28T10:10:00.000Z",
    },
    {
      id: "ev-seed-2",
      status: "SUBMITTED",
      label: "Payment proof received",
      detail: "Telebirr ref TLB8429104",
      createdAt: "2026-12-28T10:12:00.000Z",
    },
    {
      id: "ev-seed-3",
      status: "ACCEPTED",
      label: "Payment verified & order accepted",
      createdAt: "2026-12-28T10:16:00.000Z",
    },
    {
      id: "ev-seed-4",
      status: "PREPARING",
      label: "Kitchen started preparing your food",
      createdAt: "2026-12-28T10:18:00.000Z",
    },
    {
      id: "ev-seed-5",
      status: "IN_TRANSIT",
      label: "Picked up & on the way",
      createdAt: "2026-12-28T10:34:00.000Z",
    },
    {
      id: "ev-seed-6",
      status: "DELIVERED",
      label: "Delivered to your door",
      createdAt: "2026-12-28T10:43:00.000Z",
    },
    {
      id: "ev-seed-7",
      status: "COMPLETED",
      label: "Receipt confirmed by customer",
      createdAt: "2026-12-28T10:46:00.000Z",
    },
  ],
  issues: [],
  driverName: "Dawit Mekonnen",
  driverPhone: "+251 91 124 8830",
  createdAt: "2026-12-28T10:10:00.000Z",
  updatedAt: "2026-12-28T10:46:00.000Z",
};

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        profile: DEFAULT_PROFILE,
        addresses: DEFAULT_ADDRESSES,
        cart: [],
        orders: [SEEDED_COMPLETED_ORDER],
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      profile: parsed.profile ?? DEFAULT_PROFILE,
      addresses:
        Array.isArray(parsed.addresses) && parsed.addresses.length > 0
          ? parsed.addresses
          : DEFAULT_ADDRESSES,
      cart: Array.isArray(parsed.cart) ? parsed.cart : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [SEEDED_COMPLETED_ORDER],
    };
  } catch {
    return {
      profile: DEFAULT_PROFILE,
      addresses: DEFAULT_ADDRESSES,
      cart: [],
      orders: [SEEDED_COMPLETED_ORDER],
    };
  }
}

export interface CreateOrderInput {
  dropoff: {
    label?: string;
    address: string;
    contactName: string;
    contactPhone: string;
    point: GeoPoint;
  };
  customerNote: string;
  idempotencyKey: string;
}

export interface SubmitPaymentInput {
  orderId: string;
  method: PaymentMethod;
  reference: string;
  receiptName: string;
  receiptSizeBytes: number;
  receiptPreviewUrl: string;
}

interface ToastState {
  id: number;
  message: string;
  tone: "default" | "success" | "danger";
}

interface StoreContextValue {
  view: AppView;
  selectedCategory: string;
  activeOrderId: string | null;
  cartOpen: boolean;
  toast: ToastState | null;

  profile: CustomerProfile;
  addresses: SavedAddress[];
  cart: CartLine[];
  cartCount: number;
  cartSubtotalCents: number;
  orders: OrderRecord[];

  navigate: (view: AppView, opts?: { category?: string; orderId?: string }) => void;
  setCartOpen: (open: boolean) => void;
  showToast: (message: string, tone?: ToastState["tone"]) => void;
  dismissToast: () => void;

  addToCart: (item: MenuItem | CartLine) => void;
  decrementCartItem: (id: string) => void;
  removeCartItem: (id: string) => void;
  clearCart: () => void;
  reorderIntoCart: (order: OrderRecord) => void;

  signIn: (phone: string, name?: string) => void;
  updateProfile: (name: string) => void;
  signOut: () => void;

  addAddress: (addr: Omit<SavedAddress, "id">) => SavedAddress;
  updateAddress: (id: string, patch: Partial<Omit<SavedAddress, "id">>) => void;
  deleteAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;

  createOrder: (input: CreateOrderInput) => OrderRecord;
  submitPaymentProof: (input: SubmitPaymentInput) => void;
  advanceOrderStatus: (orderId: string) => void;
  cancelOrder: (orderId: string, reason: string) => void;
  confirmReceipt: (orderId: string) => void;
  reportIssue: (orderId: string, category: string, description: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [persisted, setPersisted] = useState<PersistedState>(loadInitialState);
  const [view, setView] = useState<AppView>("home");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    try {
      // Omit huge base64 data URLs if storage quota is tight
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      try {
        const light: PersistedState = {
          ...persisted,
          orders: persisted.orders.map((ord) =>
            ord.paymentProof
              ? {
                  ...ord,
                  paymentProof: { ...ord.paymentProof, receiptPreviewUrl: "" },
                }
              : ord,
          ),
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(light));
      } catch {
        // Ignore storage quota failures gracefully
      }
    }
  }, [persisted]);

  const showToast = useCallback(
    (message: string, tone: ToastState["tone"] = "default") => {
      setToast({ id: Date.now(), message, tone });
    },
    [],
  );

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const navigate = useCallback(
    (nextView: AppView, opts?: { category?: string; orderId?: string }) => {
      if (opts?.category !== undefined) {
        setSelectedCategory(opts.category);
      } else if (nextView === "menu" && view !== "menu") {
        setSelectedCategory("all");
      }
      if (opts?.orderId !== undefined) {
        setActiveOrderId(opts.orderId);
      }
      setView(nextView);
      window.scrollTo({ top: 0, behavior: "instant" });
    },
    [view],
  );

  const addToCart = useCallback((item: MenuItem | CartLine) => {
    setPersisted((prev) => {
      const existing = prev.cart.find((l) => l.id === item.id);
      const nextCart = existing
        ? prev.cart.map((l) =>
            l.id === item.id ? { ...l, quantity: l.quantity + 1 } : l,
          )
        : [
            ...prev.cart,
            {
              id: item.id,
              name: item.name,
              categoryLabel: item.categoryLabel,
              priceCents: item.priceCents,
              quantity: 1,
              imageUrl: item.imageUrl,
            },
          ];
      return { ...prev, cart: nextCart };
    });
    showToast(`Added ${item.name} to bag`);
  }, [showToast]);

  const decrementCartItem = useCallback((id: string) => {
    setPersisted((prev) => ({
      ...prev,
      cart: prev.cart.flatMap((line) =>
        line.id !== id
          ? [line]
          : line.quantity > 1
            ? [{ ...line, quantity: line.quantity - 1 }]
            : [],
      ),
    }));
  }, []);

  const removeCartItem = useCallback((id: string) => {
    setPersisted((prev) => ({
      ...prev,
      cart: prev.cart.filter((line) => line.id !== id),
    }));
  }, []);

  const clearCart = useCallback(() => {
    setPersisted((prev) => ({ ...prev, cart: [] }));
  }, []);

  const reorderIntoCart = useCallback(
    (order: OrderRecord) => {
      setPersisted((prev) => {
        const merged = new Map<string, CartLine>();
        for (const l of prev.cart) merged.set(l.id, { ...l });
        for (const l of order.lines) {
          const existing = merged.get(l.id);
          if (existing) {
            existing.quantity += l.quantity;
          } else {
            merged.set(l.id, { ...l });
          }
        }
        return { ...prev, cart: [...merged.values()] };
      });
      setCartOpen(true);
      showToast(`Added items from ${order.code} to your bag`, "success");
    },
    [showToast],
  );

  const signIn = useCallback(
    (phone: string, name?: string) => {
      const normalized = normalizePhone(phone);
      setPersisted((prev) => ({
        ...prev,
        profile: {
          phone: normalized,
          name: (name ?? prev.profile.name).trim(),
          signedIn: true,
        },
      }));
      showToast("Signed in to Go Foodie", "success");
    },
    [showToast],
  );

  const updateProfile = useCallback(
    (name: string) => {
      setPersisted((prev) => ({
        ...prev,
        profile: { ...prev.profile, name: name.trim() },
      }));
      showToast("Profile name saved", "success");
    },
    [showToast],
  );

  /** Clears cart and active order focus on sign-out so no state leaks across accounts. */
  const signOut = useCallback(() => {
    setPersisted((prev) => ({
      ...prev,
      profile: DEFAULT_PROFILE,
      cart: [],
    }));
    setActiveOrderId(null);
    setCartOpen(false);
    setView("home");
    showToast("Signed out safely");
  }, [showToast]);

  const addAddress = useCallback((addr: Omit<SavedAddress, "id">): SavedAddress => {
    const created: SavedAddress = {
      ...addr,
      id: `addr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setPersisted((prev) => {
      const next = created.isDefault
        ? prev.addresses.map((a) => ({ ...a, isDefault: false }))
        : prev.addresses;
      return {
        ...prev,
        addresses: [...next, { ...created, isDefault: created.isDefault || next.length === 0 }],
      };
    });
    showToast("Delivery address saved", "success");
    return created;
  }, [showToast]);

  const updateAddress = useCallback(
    (id: string, patch: Partial<Omit<SavedAddress, "id">>) => {
      setPersisted((prev) => ({
        ...prev,
        addresses: prev.addresses.map((a) =>
          a.id === id
            ? { ...a, ...patch }
            : patch.isDefault
              ? { ...a, isDefault: false }
              : a,
        ),
      }));
      showToast("Address updated", "success");
    },
    [showToast],
  );

  const deleteAddress = useCallback(
    (id: string) => {
      setPersisted((prev) => {
        const remaining = prev.addresses.filter((a) => a.id !== id);
        if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
          remaining[0] = { ...remaining[0]!, isDefault: true };
        }
        return { ...prev, addresses: remaining };
      });
      showToast("Address removed");
    },
    [showToast],
  );

  const setDefaultAddress = useCallback((id: string) => {
    setPersisted((prev) => ({
      ...prev,
      addresses: prev.addresses.map((a) => ({ ...a, isDefault: a.id === id })),
    }));
  }, []);

  /**
   * Explicit order creation with idempotency protection.
   * Never auto-invoked inside a useEffect on mount.
   */
  const createOrder = useCallback(
    (input: CreateOrderInput): OrderRecord => {
      const existing = persisted.orders.find(
        (o) => o.idempotencyKey === input.idempotencyKey,
      );
      if (existing) {
        return existing;
      }
      const subtotalCents = persisted.cart.reduce(
        (sum, line) => sum + line.priceCents * line.quantity,
        0,
      );
      const distanceKm = computeRoadDistanceKm(input.dropoff.point);
      const deliveryFeeCents = estimateDeliveryFeeCents(distanceKm);
      const totalCents = subtotalCents + deliveryFeeCents;
      const now = new Date().toISOString();

      const order: OrderRecord = {
        id: `ord-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        code: generateOrderCode(),
        idempotencyKey: input.idempotencyKey,
        status: "PAYMENT_PENDING",
        paymentStatus: "AWAITING_PROOF",
        paymentReviewNote: null,
        problemFlag: false,
        lines: persisted.cart.map((l) => ({ ...l })),
        subtotalCents,
        deliveryFeeCents,
        totalCents,
        distanceKm,
        dropoff: input.dropoff,
        customerNote: input.customerNote.trim(),
        paymentProof: null,
        timeline: [
          {
            id: newIdempotencyKey(),
            status: "PAYMENT_PENDING",
            label: "Order placed — awaiting payment proof",
            detail: `${KITCHEN_INFO.name} · ${distanceKm.toFixed(1)} km route`,
            createdAt: now,
          },
        ],
        issues: [],
        createdAt: now,
        updatedAt: now,
      };

      setPersisted((prev) => ({
        ...prev,
        cart: [],
        profile: prev.profile.signedIn
          ? prev.profile
          : {
              ...prev.profile,
              name: prev.profile.name || input.dropoff.contactName,
              phone: prev.profile.phone || normalizePhone(input.dropoff.contactPhone),
            },
        orders: [order, ...prev.orders],
      }));
      setActiveOrderId(order.id);
      return order;
    },
    [persisted.cart, persisted.orders],
  );

  const submitPaymentProof = useCallback(
    (input: SubmitPaymentInput) => {
      const now = new Date().toISOString();
      setPersisted((prev) => ({
        ...prev,
        orders: prev.orders.map((ord) => {
          if (ord.id !== input.orderId) return ord;
          return {
            ...ord,
            status: "SUBMITTED",
            paymentStatus: "UNDER_REVIEW",
            paymentReviewNote: null,
            paymentProof: {
              method: input.method,
              reference: input.reference.trim().toUpperCase(),
              receiptName: input.receiptName,
              receiptSizeBytes: input.receiptSizeBytes,
              receiptPreviewUrl: input.receiptPreviewUrl,
              submittedAt: now,
            },
            timeline: [
              ...ord.timeline,
              {
                id: newIdempotencyKey(),
                status: "SUBMITTED",
                label: "Payment proof submitted for review",
                detail: `${input.method === "TELEBIRR" ? "Telebirr" : "CBE"} ref ${input.reference.trim().toUpperCase()}`,
                createdAt: now,
              },
            ],
            updatedAt: now,
          };
        }),
      }));
      showToast("Payment proof sent for verification", "success");
    },
    [showToast],
  );

  const advanceOrderStatus = useCallback((orderId: string) => {
    const now = new Date().toISOString();
    setPersisted((prev) => ({
      ...prev,
      orders: prev.orders.map((ord) => {
        if (ord.id !== orderId || isTerminalOrder(ord.status)) return ord;
        const next = getNextSimulatedStatus(ord.status);
        if (!next) return ord;
        const assignedDriver =
          next === "DRIVER_ASSIGNED" && !ord.driverName
            ? { driverName: "Dawit Mekonnen", driverPhone: "+251 91 124 8830" }
            : {};
        const paymentStatus =
          next === "ACCEPTED" || ord.paymentStatus === "APPROVED"
            ? "APPROVED"
            : ord.paymentStatus;
        return {
          ...ord,
          ...assignedDriver,
          status: next,
          paymentStatus,
          problemFlag: next === "COMPLETED" ? false : ord.problemFlag,
          timeline: [
            ...ord.timeline,
            {
              id: newIdempotencyKey(),
              status: next,
              label: STATUS_LABELS[next],
              createdAt: now,
            },
          ],
          updatedAt: now,
        };
      }),
    }));
  }, []);

  const cancelOrder = useCallback(
    (orderId: string, reason: string) => {
      const now = new Date().toISOString();
      setPersisted((prev) => ({
        ...prev,
        orders: prev.orders.map((ord) => {
          if (ord.id !== orderId) return ord;
          return {
            ...ord,
            status: "CANCELLED",
            cancellationReason: reason,
            problemFlag: false,
            timeline: [
              ...ord.timeline,
              {
                id: newIdempotencyKey(),
                status: "CANCELLED",
                label: "Order cancelled by customer",
                detail: reason,
                createdAt: now,
              },
            ],
            updatedAt: now,
          };
        }),
      }));
      showToast("Order cancelled");
    },
    [showToast],
  );

  const confirmReceipt = useCallback(
    (orderId: string) => {
      const now = new Date().toISOString();
      setPersisted((prev) => ({
        ...prev,
        orders: prev.orders.map((ord) => {
          if (ord.id !== orderId) return ord;
          return {
            ...ord,
            status: "COMPLETED",
            problemFlag: false,
            timeline: [
              ...ord.timeline,
              {
                id: newIdempotencyKey(),
                status: "COMPLETED",
                label: "Receipt confirmed by customer",
                createdAt: now,
              },
            ],
            updatedAt: now,
          };
        }),
      }));
      showToast("Thanks! Enjoy your meal.", "success");
    },
    [showToast],
  );

  const reportIssue = useCallback(
    (orderId: string, category: string, description: string) => {
      const now = new Date().toISOString();
      const report: IssueReport = {
        id: newIdempotencyKey(),
        orderId,
        category,
        description: description.trim(),
        createdAt: now,
      };
      setPersisted((prev) => ({
        ...prev,
        orders: prev.orders.map((ord) => {
          if (ord.id !== orderId) return ord;
          return {
            ...ord,
            problemFlag: true,
            issues: [report, ...ord.issues],
            timeline: [
              ...ord.timeline,
              {
                id: newIdempotencyKey(),
                status: ord.status as OrderStatus,
                label: "Issue reported to support",
                detail: category,
                createdAt: now,
              },
            ],
            updatedAt: now,
          };
        }),
      }));
      showToast("Issue sent to Go Foodie support", "success");
    },
    [showToast],
  );

  const cartCount = useMemo(
    () => persisted.cart.reduce((sum, l) => sum + l.quantity, 0),
    [persisted.cart],
  );

  const cartSubtotalCents = useMemo(
    () => persisted.cart.reduce((sum, l) => sum + l.priceCents * l.quantity, 0),
    [persisted.cart],
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      view,
      selectedCategory,
      activeOrderId,
      cartOpen,
      toast,
      profile: persisted.profile,
      addresses: persisted.addresses,
      cart: persisted.cart,
      cartCount,
      cartSubtotalCents,
      orders: persisted.orders,
      navigate,
      setCartOpen,
      showToast,
      dismissToast,
      addToCart,
      decrementCartItem,
      removeCartItem,
      clearCart,
      reorderIntoCart,
      signIn,
      updateProfile,
      signOut,
      addAddress,
      updateAddress,
      deleteAddress,
      setDefaultAddress,
      createOrder,
      submitPaymentProof,
      advanceOrderStatus,
      cancelOrder,
      confirmReceipt,
      reportIssue,
    }),
    [
      view,
      selectedCategory,
      activeOrderId,
      cartOpen,
      toast,
      persisted,
      cartCount,
      cartSubtotalCents,
      navigate,
      showToast,
      dismissToast,
      addToCart,
      decrementCartItem,
      removeCartItem,
      clearCart,
      reorderIntoCart,
      signIn,
      updateProfile,
      signOut,
      addAddress,
      updateAddress,
      deleteAddress,
      setDefaultAddress,
      createOrder,
      submitPaymentProof,
      advanceOrderStatus,
      cancelOrder,
      confirmReceipt,
      reportIssue,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
