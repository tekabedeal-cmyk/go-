import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  ApiError,
  cancelFoodOrder,
  confirmDelivery,
  createFoodOrder as createRemoteFoodOrder,
  getDeliveryEvents,
  getFoodOrder,
  getPublicMenu,
  listFoodOrders,
  reportDeliveryIssue,
  refreshSession,
  requestOtp,
  submitPayment,
  uploadPaymentReceipt,
  verifyOtp,
  type TokenPair,
} from "../api/client";
import { KITCHEN_INFO, mapLiveMenuItems, type MenuItem } from "../data/menu";
import type {
  AppView,
  CartLine,
  CustomerProfile,
  GeoPoint,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  SavedAddress,
} from "../types";
import {
  computeRoadDistanceKm,
  newIdempotencyKey,
  normalizePhone,
  isActiveOrder,
  STATUS_LABELS,
} from "../utils/delivery";

const STORAGE_KEY = "gofoodie.customer.connected.v1";
const SESSION_KEY = "gofoodie.customer.session.v1";

function readSession(): TokenPair | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) as TokenPair : null;
  } catch {
    return null;
  }
}

const DELIVERY_STATUS_TO_ORDER_STATUS: Record<string, OrderStatus> = {
  REQUESTED: "READY_FOR_RIDER",
  CONFIRMED: "READY_FOR_RIDER",
  DRIVER_ASSIGNED: "DRIVER_ASSIGNED",
  DRIVER_EN_ROUTE: "DRIVER_EN_ROUTE",
  ARRIVED_AT_PICKUP: "ARRIVED_AT_PICKUP",
  PICKED_UP: "PICKED_UP",
  IN_TRANSIT: "IN_TRANSIT",
  ARRIVED_AT_DROPOFF: "ARRIVED_AT_DROPOFF",
  DELIVERED: "DELIVERED",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
  FAILED: "FAILED",
};

function remoteOrderStatus(foodStatus: string, deliveryStatus?: string | null): OrderStatus {
  if (deliveryStatus) return DELIVERY_STATUS_TO_ORDER_STATUS[deliveryStatus] ?? "READY_FOR_RIDER";
  return foodStatus === "REJECTED" ? "FAILED" : foodStatus as OrderStatus;
}

function orderFromServer(detail: Awaited<ReturnType<typeof getFoodOrder>>["data"], menu: MenuItem[]): OrderRecord {
  if (!detail.dropoff) throw new Error("Order history is missing delivery details.");
  const status = remoteOrderStatus(detail.status, detail.delivery?.status);
  const lines = detail.lines.map((line) => {
    const item = menu.find((candidate) => candidate.name.toLowerCase() === line.name.toLowerCase());
    return {
      id: item?.id ?? line.id,
      name: line.name,
      categoryLabel: item?.categoryLabel ?? "Order item",
      priceCents: line.unitPrice,
      quantity: line.quantity,
      ...(item?.imageUrl ? { imageUrl: item.imageUrl } : {}),
    };
  });
  const subtotalCents = lines.reduce((sum, line) => sum + line.priceCents * line.quantity, 0);
  const point = detail.dropoff.point;
  const createdAt = detail.createdAt;
  return {
    id: detail.id,
    deliveryId: detail.delivery?.id,
    code: detail.code,
    idempotencyKey: `server-${detail.id}`,
    status,
    paymentStatus: detail.paymentStatus as OrderRecord["paymentStatus"],
    paymentReviewNote: detail.paymentReviewNote,
    problemFlag: false,
    lines,
    subtotalCents,
    deliveryFeeCents: Math.max(0, detail.total - subtotalCents),
    totalCents: detail.total,
    distanceKm: computeRoadDistanceKm(point),
    dropoff: { address: detail.dropoff.address, contactName: detail.dropoff.contactName, contactPhone: detail.dropoff.contactPhone, point },
    customerNote: "",
    paymentProof: null,
    timeline: [{ id: `server-${detail.id}-${status}`, status, label: STATUS_LABELS[status], createdAt }],
    issues: [],
    createdAt,
    updatedAt: createdAt,
  };
}

interface PersistedState {
  profile: CustomerProfile;
  addresses: SavedAddress[];
  cart: CartLine[];
  orders: OrderRecord[];
}

const DEFAULT_ADDRESSES: SavedAddress[] = [];

const DEFAULT_PROFILE: CustomerProfile = {
  name: "",
  phone: "",
  signedIn: false,
};

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        profile: DEFAULT_PROFILE,
        addresses: DEFAULT_ADDRESSES,
        cart: [],
        orders: [],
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
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    };
  } catch {
    return {
      profile: DEFAULT_PROFILE,
      addresses: DEFAULT_ADDRESSES,
      cart: [],
      orders: [],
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
  receiptFile: File;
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
  menuItems: MenuItem[];
  menuLoading: boolean;
  menuError: string | null;
  refreshMenu: () => Promise<void>;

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

  requestSignInCode: (phone: string) => Promise<void>;
  signIn: (phone: string, code: string, name?: string) => Promise<void>;
  updateProfile: (name: string) => void;
  signOut: () => void;

  addAddress: (addr: Omit<SavedAddress, "id">) => SavedAddress;
  updateAddress: (id: string, patch: Partial<Omit<SavedAddress, "id">>) => void;
  deleteAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;

  createOrder: (input: CreateOrderInput) => Promise<OrderRecord>;
  submitPaymentProof: (input: SubmitPaymentInput) => Promise<void>;
  refreshOrder: (orderId: string) => Promise<void>;
  cancelOrder: (orderId: string, reason: string) => Promise<void>;
  confirmReceipt: (orderId: string) => Promise<void>;
  reportIssue: (orderId: string, category: string, description: string) => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [persisted, setPersisted] = useState<PersistedState>(loadInitialState);
  const [session, setSession] = useState<TokenPair | null>(readSession);
  const sessionRef = useRef<TokenPair | null>(session);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [view, setView] = useState<AppView>("home");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [activeOrderId, setActiveOrderId] = useState<string | null>(() =>
    persisted.orders.find((order) => isActiveOrder(order))?.id ?? null,
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const refreshMenu = useCallback(async (signal?: AbortSignal) => {
    setMenuLoading(true);
    try {
      const response = await getPublicMenu(signal);
      const liveMenu = mapLiveMenuItems(response.data.items);
      if (liveMenu.length === 0) {
        throw new Error("The live menu has no customer-visible items.");
      }
      setMenuItems(liveMenu);
      setMenuError(null);
      setPersisted((prev) => {
        const liveById = new Map(liveMenu.map((item) => [item.id, item]));
        return {
          ...prev,
          cart: prev.cart.flatMap((line) => {
            const current = liveById.get(line.id);
            return current
              ? [{ ...line, name: current.name, categoryLabel: current.categoryLabel, priceCents: current.priceCents, imageUrl: current.imageUrl }]
              : [];
          }),
        };
      });
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === "AbortError") return;
      setMenuError(cause instanceof Error ? cause.message : "Unable to load the current menu.");
    } finally {
      if (!signal?.aborted) setMenuLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void refreshMenu(controller.signal);
    return () => controller.abort();
  }, [refreshMenu]);

  useEffect(() => {
    try {
      const safeState: PersistedState = {
        ...persisted,
        orders: persisted.orders.map((order) => order.paymentProof
          ? { ...order, paymentProof: { ...order.paymentProof, receiptPreviewUrl: "" } }
          : order),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(safeState));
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

  const saveSession = useCallback((next: TokenPair | null) => {
    sessionRef.current = next;
    setSession(next);
    try {
      if (next) sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
      else sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // The current tab can continue using in-memory tokens if storage is blocked.
    }
  }, []);

  const withAuth = useCallback(async <T,>(run: (accessToken: string) => Promise<T>): Promise<T> => {
    const current = sessionRef.current;
    if (!current) throw new Error("Sign in with your phone number before placing an order.");
    try {
      return await run(current.accessToken);
    } catch (cause) {
      if (!(cause instanceof ApiError) || cause.status !== 401 || !current.refreshToken) throw cause;
      const refreshed = await refreshSession(current.refreshToken);
      saveSession(refreshed.data);
      return run(refreshed.data.accessToken);
    }
  }, [saveSession]);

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

  const requestSignInCode = useCallback(async (phone: string) => {
    await requestOtp(normalizePhone(phone));
    showToast("We sent a sign-in code to your phone", "success");
  }, [showToast]);

  const signIn = useCallback(async (phone: string, code: string, name?: string) => {
    const normalized = normalizePhone(phone);
    const result = await verifyOtp(normalized, code.trim());
    saveSession(result.data);
    let serverOrders: OrderRecord[] | null = null;
    try {
      const history = await withAuth((accessToken) => listFoodOrders(accessToken));
      serverOrders = history.data.map((order) => orderFromServer(order, menuItems));
    } catch {
      // Older deployed API versions may not expose cross-device order history yet.
    }
    setPersisted((prev) => ({
      ...prev,
      profile: {
        phone: normalized,
        name: (name ?? prev.profile.name).trim(),
        signedIn: true,
      },
      ...(serverOrders ? { orders: serverOrders } : {
        orders: prev.profile.phone && normalizePhone(prev.profile.phone) !== normalized ? [] : prev.orders,
      }),
    }));
    const currentOrder = serverOrders?.find((order) => isActiveOrder(order));
    if (currentOrder) setActiveOrderId(currentOrder.id);
    showToast("Signed in to Go Foodie", "success");
  }, [menuItems, saveSession, showToast, withAuth]);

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
    saveSession(null);
    setPersisted((prev) => ({
      ...prev,
      profile: DEFAULT_PROFILE,
      addresses: DEFAULT_ADDRESSES,
      cart: [],
      orders: [],
    }));
    setActiveOrderId(null);
    setCartOpen(false);
    setView("home");
    showToast("Signed out safely");
  }, [saveSession, showToast]);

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
    async (input: CreateOrderInput): Promise<OrderRecord> => {
      const existing = persisted.orders.find(
        (o) => o.idempotencyKey === input.idempotencyKey,
      );
      if (existing) {
        return existing;
      }

      if (persisted.cart.length === 0) throw new Error("Your bag is empty.");
      const created = await withAuth((accessToken) => createRemoteFoodOrder({
        lines: persisted.cart.map((line) => ({ menuItemId: line.id, quantity: line.quantity })),
        dropoff: {
          address: input.dropoff.address,
          contactName: input.dropoff.contactName,
          contactPhone: input.dropoff.contactPhone,
          lat: input.dropoff.point.lat,
          lng: input.dropoff.point.lng,
        },
        customerNote: input.customerNote.trim() || undefined,
      }, accessToken, input.idempotencyKey));

      const subtotalCents = created.data.subtotal;
      const distanceKm = computeRoadDistanceKm(input.dropoff.point);
      const totalCents = created.data.total;
      const deliveryFeeCents = Math.max(0, totalCents - subtotalCents);
      const now = new Date().toISOString();

      const order: OrderRecord = {
        id: created.data.id,
        code: created.data.code,
        idempotencyKey: input.idempotencyKey,
        status: created.data.status as OrderStatus,
        paymentStatus: "AWAITING_PROOF",
        paymentReviewNote: null,
        problemFlag: false,
        lines: persisted.cart.map((line) => {
          const serverLine = created.data.lines.find((candidate) => candidate.name === line.name);
          return { ...line, priceCents: serverLine?.unitPrice ?? line.priceCents };
        }),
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
    [persisted.cart, persisted.orders, withAuth],
  );

  const submitPaymentProof = useCallback(
    async (input: SubmitPaymentInput): Promise<void> => {
      const order = persisted.orders.find((candidate) => candidate.id === input.orderId);
      if (!order) throw new Error("That order is no longer available in this session.");
      const uploaded = await withAuth((accessToken) =>
        uploadPaymentReceipt(order.id, input.receiptFile, accessToken),
      );
      await withAuth((accessToken) => submitPayment(order.id, {
        method: input.method,
        reference: input.reference.trim(),
        receiptUrl: uploaded.data.receiptUrl,
      }, accessToken));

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
    [persisted.orders, showToast, withAuth],
  );

  const refreshOrder = useCallback(async (orderId: string): Promise<void> => {
    const remote = await withAuth((accessToken) => getFoodOrder(orderId, accessToken));
    const eventRows = remote.data.delivery
      ? await withAuth((accessToken) => getDeliveryEvents(remote.data.delivery!.id, accessToken)).catch(() => ({ data: [] }))
      : { data: [] };
    const remoteStatus = remoteOrderStatus(remote.data.status, remote.data.delivery?.status);
    setPersisted((prev) => ({
      ...prev,
      orders: prev.orders.map((order) => {
        if (order.id !== orderId) return order;
        const nextTimeline = eventRows.data
          .filter((event) => Boolean(event.toStatus) && Boolean(STATUS_LABELS[event.toStatus as OrderStatus]))
          .map((event) => ({
            id: event.id,
            status: event.toStatus as OrderStatus,
            label: STATUS_LABELS[event.toStatus as OrderStatus],
            createdAt: event.createdAt,
          }));
        const timeline = nextTimeline.length > 0
          ? nextTimeline
          : remoteStatus !== order.status
            ? [...order.timeline, {
                id: `server-${orderId}-${remoteStatus}`,
                status: remoteStatus,
                label: STATUS_LABELS[remoteStatus],
                createdAt: remote.data.createdAt,
              }]
            : order.timeline;
        const subtotalCents = remote.data.lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
        return {
          ...order,
          code: remote.data.code,
          status: remoteStatus ?? order.status,
          paymentStatus: remote.data.paymentStatus as OrderRecord["paymentStatus"],
          paymentReviewNote: remote.data.paymentReviewNote,
          subtotalCents,
          deliveryFeeCents: Math.max(0, remote.data.total - subtotalCents),
          totalCents: remote.data.total,
          deliveryId: remote.data.delivery?.id,
          lines: remote.data.lines.map((line, index) => ({
            ...order.lines[index],
            id: order.lines[index]?.id ?? line.id,
            name: line.name,
            priceCents: line.unitPrice,
            quantity: line.quantity,
          })),
          dropoff: remote.data.dropoff ? {
            ...order.dropoff,
            address: remote.data.dropoff.address,
            contactName: remote.data.dropoff.contactName,
            contactPhone: remote.data.dropoff.contactPhone,
            point: remote.data.dropoff.point,
          } : order.dropoff,
          problemFlag: eventRows.data.some((event) => event.type === "PROBLEM_REPORTED"),
          timeline,
          updatedAt: new Date().toISOString(),
        };
      }),
    }));
  }, [withAuth]);

  useEffect(() => {
    if (!activeOrderId || !session) return;
    const sync = () => { void refreshOrder(activeOrderId).catch(() => undefined); };
    sync();
    const timer = window.setInterval(sync, 7000);
    return () => window.clearInterval(timer);
  }, [activeOrderId, refreshOrder, session]);

  const cancelOrder = useCallback(
    async (orderId: string, reason: string) => {
      try {
        await withAuth((accessToken) => cancelFoodOrder(orderId, accessToken));
      } catch (cause) {
        showToast(cause instanceof Error ? cause.message : "Unable to cancel this order.", "danger");
        return;
      }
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
    [showToast, withAuth],
  );

  const confirmReceipt = useCallback(
    async (orderId: string) => {
      const order = persisted.orders.find((candidate) => candidate.id === orderId);
      if (!order?.deliveryId) {
        showToast("Delivery confirmation is not available yet.");
        return;
      }
      try {
        await withAuth((accessToken) => confirmDelivery(order.deliveryId!, accessToken));
        await refreshOrder(orderId);
        showToast("Thanks! Enjoy your meal.", "success");
      } catch (cause) {
        showToast(cause instanceof Error ? cause.message : "Unable to confirm delivery.", "danger");
      }
    },
    [persisted.orders, refreshOrder, showToast, withAuth],
  );

  const reportIssue = useCallback(
    async (orderId: string, category: string, description: string) => {
      const order = persisted.orders.find((candidate) => candidate.id === orderId);
      if (!order?.deliveryId) {
        showToast("Delivery support opens when a rider is assigned.");
        return;
      }
      try {
        await withAuth((accessToken) => reportDeliveryIssue(order.deliveryId!, `${category}: ${description.trim()}`, accessToken));
        await refreshOrder(orderId);
        showToast("Issue sent to Go Foodie support", "success");
      } catch (cause) {
        showToast(cause instanceof Error ? cause.message : "Unable to report this issue.", "danger");
      }
    },
    [persisted.orders, refreshOrder, showToast, withAuth],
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
      menuItems,
      menuLoading,
      menuError,
      refreshMenu: () => refreshMenu(),
      profile: { ...persisted.profile, signedIn: Boolean(session) },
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
      requestSignInCode,
      signIn,
      updateProfile,
      signOut,
      addAddress,
      updateAddress,
      deleteAddress,
      setDefaultAddress,
      createOrder,
      submitPaymentProof,
      refreshOrder,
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
      menuItems,
      menuLoading,
      menuError,
      refreshMenu,
      session,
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
      requestSignInCode,
      signIn,
      updateProfile,
      signOut,
      addAddress,
      updateAddress,
      deleteAddress,
      setDefaultAddress,
      createOrder,
      submitPaymentProof,
      refreshOrder,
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
