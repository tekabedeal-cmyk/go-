import { newIdempotencyKey } from "../utils/delivery";

const DEFAULT_API_URL = "https://77.216.217.129/gofoodie";

export const API_BASE_URL = (import.meta.env.VITE_GOFOODIE_API_URL ?? DEFAULT_API_URL)
  .replace(/\/+$/, "");

const API_PREFIX = "/api/v1";

export interface PublicMenuItem {
  id: string;
  sourceKey: string;
  category: string;
  name: string;
  /** Integer cents, as returned by the GoFoodie backend. */
  price: number;
}

export interface PublicMenuResponse {
  data: {
    name: string;
    items: PublicMenuItem[];
  };
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  userId: string;
}

export interface CreatedFoodOrder {
  id: string;
  code: string;
  status: string;
  subtotal: number;
  total: number;
  lines: Array<{ id: string; name: string; unitPrice: number; quantity: number }>;
}

export interface FoodOrderDetail {
  id: string;
  code: string;
  status: string;
  paymentStatus: string;
  paymentReviewNote: string | null;
  businessName: string;
  total: number;
  createdAt: string;
  dropoff?: { address: string; contactName: string; contactPhone: string; point: { lat: number; lng: number } };
  lines: Array<{ id: string; name: string; unitPrice: number; quantity: number }>;
  delivery: { id: string; status: string } | null;
  canCancel: boolean;
}

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => null) as unknown;
  if (!response.ok) {
    const error = typeof body === "object" && body !== null && "error" in body
      ? (body as { error?: { message?: string } }).error?.message
      : undefined;
    throw new ApiError(error ?? `Go Foodie request failed (${response.status}).`, response.status);
  }
  return body as T;
}

async function request<T>(path: string, options: {
  method?: string;
  accessToken?: string;
  body?: unknown;
  idempotencyKey?: string;
} = {}): Promise<T> {
  return parseResponse<T>(await fetch(`${API_BASE_URL}${API_PREFIX}${path}`, {
    method: options.method ?? "GET",
    headers: {
      Accept: "application/json",
      ...(options.body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(options.accessToken ? { Authorization: `Bearer ${options.accessToken}` } : {}),
      ...(options.idempotencyKey ? { "Idempotency-Key": options.idempotencyKey } : {}),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  }));
}

export async function getPublicMenu(signal?: AbortSignal): Promise<PublicMenuResponse> {
  const response = await fetch(
    `${API_BASE_URL}${API_PREFIX}/businesses/go-foodie/menu`,
    { signal, headers: { Accept: "application/json" } },
  );
  if (!response.ok) {
    throw new Error(`Menu request failed (${response.status}). Please try again.`);
  }
  return response.json() as Promise<PublicMenuResponse>;
}

export async function requestOtp(phone: string): Promise<void> {
  await request("/auth/otp/request", { method: "POST", body: { phone } });
}

export async function verifyOtp(phone: string, code: string): Promise<{ data: TokenPair }> {
  return request("/auth/otp/verify", { method: "POST", body: { phone, code } });
}

export async function refreshSession(refreshToken: string): Promise<{ data: TokenPair }> {
  return request("/auth/refresh", { method: "POST", body: { refreshToken } });
}

export async function createFoodOrder(input: {
  lines: Array<{ menuItemId: string; quantity: number }>;
  dropoff: { address: string; contactName: string; contactPhone: string; lat: number; lng: number };
  customerNote?: string;
}, accessToken: string, idempotencyKey: string): Promise<{ data: CreatedFoodOrder }> {
  return request("/food-orders", {
    method: "POST",
    accessToken,
    idempotencyKey,
    body: { businessSlug: "go-foodie", ...input },
  });
}

export async function uploadPaymentReceipt(orderId: string, file: File, accessToken: string): Promise<{ data: { receiptUrl: string } }> {
  const form = new FormData();
  form.append("receipt", file);
  const response = await fetch(
    `${API_BASE_URL}${API_PREFIX}/media/payment-receipts/${encodeURIComponent(orderId)}`,
    { method: "POST", headers: { Authorization: `Bearer ${accessToken}` }, body: form },
  );
  return parseResponse(response);
}

export async function submitPayment(orderId: string, input: {
  method: "TELEBIRR" | "CBE";
  reference: string;
  receiptUrl: string;
}, accessToken: string): Promise<void> {
  await request(`/food-orders/${encodeURIComponent(orderId)}/payment`, {
    method: "POST", accessToken, body: input,
  });
}

export async function getFoodOrder(orderId: string, accessToken: string): Promise<{ data: FoodOrderDetail }> {
  return request(`/food-orders/${encodeURIComponent(orderId)}`, { accessToken });
}

export async function listFoodOrders(accessToken: string): Promise<{ data: FoodOrderDetail[] }> {
  return request("/food-orders", { accessToken });
}

export async function cancelFoodOrder(orderId: string, accessToken: string): Promise<void> {
  await request(`/food-orders/${encodeURIComponent(orderId)}/cancel`, { method: "POST", accessToken });
}

export interface DeliveryEvent {
  id: string;
  type: string;
  fromStatus: string | null;
  toStatus: string | null;
  metadata: unknown;
  createdAt: string;
}

export async function getDeliveryEvents(deliveryId: string, accessToken: string): Promise<{ data: DeliveryEvent[] }> {
  return request(`/deliveries/${encodeURIComponent(deliveryId)}/events`, { accessToken });
}

export async function confirmDelivery(deliveryId: string, accessToken: string): Promise<void> {
  await request(`/deliveries/${encodeURIComponent(deliveryId)}/confirm`, {
    method: "POST", accessToken, idempotencyKey: newIdempotencyKey(),
  });
}

export async function reportDeliveryIssue(deliveryId: string, description: string, accessToken: string): Promise<void> {
  await request(`/deliveries/${encodeURIComponent(deliveryId)}/report-issue`, {
    method: "POST",
    accessToken,
    idempotencyKey: newIdempotencyKey(),
    body: { type: "OTHER", description },
  });
}
