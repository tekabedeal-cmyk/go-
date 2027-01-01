import { KITCHEN_INFO } from "../data/menu";
import type { GeoPoint, OrderRecord, OrderStatus } from "../types";

export const INCIDENT_BANNER = "Support is handling this delivery";

export const STATUS_LABELS: Record<OrderStatus, string> = {
  PAYMENT_PENDING: "Awaiting payment proof",
  SUBMITTED: "Waiting for kitchen confirmation",
  ACCEPTED: "Order accepted",
  PREPARING: "Being prepared",
  READY_FOR_RIDER: "Packed — finding your rider",
  DRIVER_ASSIGNED: "Driver assigned",
  DRIVER_EN_ROUTE: "Driver heading to Go Foodie",
  ARRIVED_AT_PICKUP: "Driver has arrived at pickup",
  PICKED_UP: "Picked up from kitchen",
  IN_TRANSIT: "On the way to you",
  ARRIVED_AT_DROPOFF: "Driver has arrived at your door",
  DELIVERED: "Delivered — confirm receipt",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  FAILED: "Could not be completed",
};

export const SHORT_STATUS_LABELS: Record<OrderStatus, string> = {
  PAYMENT_PENDING: "Unpaid",
  SUBMITTED: "Under review",
  ACCEPTED: "Accepted",
  PREPARING: "Preparing",
  READY_FOR_RIDER: "Finding rider",
  DRIVER_ASSIGNED: "Rider assigned",
  DRIVER_EN_ROUTE: "To kitchen",
  ARRIVED_AT_PICKUP: "At kitchen",
  PICKED_UP: "Picked up",
  IN_TRANSIT: "On the way",
  ARRIVED_AT_DROPOFF: "Arriving",
  DELIVERED: "Delivered",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  FAILED: "Failed",
};

export const TERMINAL_STATUSES = new Set<OrderStatus>([
  "COMPLETED",
  "CANCELLED",
  "FAILED",
]);

export const PRE_PICKUP_CANCELABLE_STATUSES = new Set<OrderStatus>([
  "PAYMENT_PENDING",
  "SUBMITTED",
  "ACCEPTED",
  "PREPARING",
  "READY_FOR_RIDER",
  "DRIVER_ASSIGNED",
  "DRIVER_EN_ROUTE",
  "ARRIVED_AT_PICKUP",
]);

export const STATUS_SEQUENCE: OrderStatus[] = [
  "PAYMENT_PENDING",
  "SUBMITTED",
  "ACCEPTED",
  "PREPARING",
  "READY_FOR_RIDER",
  "DRIVER_ASSIGNED",
  "ARRIVED_AT_PICKUP",
  "PICKED_UP",
  "IN_TRANSIT",
  "ARRIVED_AT_DROPOFF",
  "DELIVERED",
  "COMPLETED",
];

export const CANCEL_REASONS = [
  "Ordered by mistake",
  "Need to change items",
  "Wrong delivery address",
  "Taking too long",
] as const;

export const ISSUE_CATEGORIES = [
  "Driver taking longer than expected",
  "Order item missing or incorrect",
  "Payment verification question",
  "Unable to reach driver",
  "Other delivery issue",
] as const;

export interface NeighborhoodPreset {
  id: string;
  label: string;
  address: string;
  point: GeoPoint;
}

/** Well-known Addis Ababa / Kaliti area presets around Go Foodie Kitchen. */
export const AREA_PRESETS: NeighborhoodPreset[] = [
  {
    id: "kaliti-center",
    label: "Kaliti Center",
    address: "Kaliti Total Roundabout, Addis Ababa",
    point: { lat: 8.8825, lng: 38.8092 },
  },
  {
    id: "kality-akaki",
    label: "Akaki Road",
    address: "Akaki Kality Main Road, Addis Ababa",
    point: { lat: 8.8672, lng: 38.8148 },
  },
  {
    id: "saris",
    label: "Saris Abo",
    address: "Saris Abo Junction, Addis Ababa",
    point: { lat: 8.9184, lng: 38.7652 },
  },
  {
    id: "gotera",
    label: "Gotera",
    address: "Gotera Interchange, Addis Ababa",
    point: { lat: 8.9721, lng: 38.7586 },
  },
  {
    id: "bole-michael",
    label: "Bole Michael",
    address: "Bole Michael Ring Road, Addis Ababa",
    point: { lat: 8.9834, lng: 38.7825 },
  },
  {
    id: "tuludimtu",
    label: "Tulu Dimtu",
    address: "Tulu Dimtu Square, Addis Ababa",
    point: { lat: 8.8902, lng: 38.8286 },
  },
];

export function isTerminalOrder(status: OrderStatus): boolean {
  return TERMINAL_STATUSES.has(status);
}

export function isActiveOrder(order: OrderRecord): boolean {
  return !TERMINAL_STATUSES.has(order.status);
}

export function canCancelOrder(order: OrderRecord): boolean {
  return PRE_PICKUP_CANCELABLE_STATUSES.has(order.status);
}

export function canConfirmReceipt(order: OrderRecord): boolean {
  return order.status === "DELIVERED";
}

export function getNextSimulatedStatus(current: OrderStatus): OrderStatus | null {
  const idx = STATUS_SEQUENCE.indexOf(current);
  if (idx === -1 || idx >= STATUS_SEQUENCE.length - 1) return null;
  return STATUS_SEQUENCE[idx + 1] ?? null;
}

/** Haversine distance in kilometers between two coordinates. */
export function computeDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return Math.max(0.3, Math.round(R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)) * 10) / 10);
}

/** Distance from Go Foodie Kitchen in Kaliti, adjusted slightly for road routing. */
export function computeRoadDistanceKm(point: GeoPoint): number {
  const straight = computeDistanceKm(
    { lat: KITCHEN_INFO.lat, lng: KITCHEN_INFO.lng },
    point,
  );
  return Math.round(straight * 1.25 * 10) / 10;
}

/** Estimated road delivery duration in minutes. */
export function computeEtaMinutes(roadKm: number): number {
  return Math.max(18, Math.round(14 + roadKm * 3.2));
}

/** Transparent delivery fee in integer cents ETB. */
export function estimateDeliveryFeeCents(roadKm: number): number {
  const baseEtb = 80;
  const perKmEtb = 18;
  const feeEtb = Math.min(350, Math.round((baseEtb + roadKm * perKmEtb) / 10) * 10);
  return feeEtb * 100;
}

export function isValidPhone(raw: string): boolean {
  const cleaned = raw.trim().replace(/[\s-]/g, "");
  return /^\+?[0-9]{9,15}$/.test(cleaned);
}

export function normalizePhone(raw: string): string {
  const cleaned = raw.trim().replace(/[\s-]/g, "");
  if (cleaned.startsWith("09") || cleaned.startsWith("07")) {
    return `+251${cleaned.slice(1)}`;
  }
  return cleaned;
}

export function validateName(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.length < 2) return "Enter your name (at least 2 characters).";
  if (trimmed.length > 120) return "Keep your name under 120 characters.";
  return null;
}

export function newIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `idem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function generateOrderCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `GF-${num}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "GF";
  return parts
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("");
}

export function formatOrderTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function formatOrderDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString([], {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export const ALLOWED_RECEIPT_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;

export interface FaqItem {
  question: string;
  answer: string;
}

export const CUSTOMER_FAQ: FaqItem[] = [
  {
    question: "How do I pay for my order?",
    answer:
      "After reviewing your delivery details and placing the order, transfer the exact total via Telebirr or Commercial Bank of Ethiopia (CBE), enter your transaction reference number, and attach your receipt screenshot for verification.",
  },
  {
    question: "Can I cancel my order?",
    answer:
      "Yes, anytime before the rider picks up your food. Open your order from the Orders tab, choose Cancel order, and select a reason. Once food is picked up and on the way, cancellation is no longer available.",
  },
  {
    question: "How do I track my food?",
    answer:
      "Open the Orders tab and select any active order to follow its live timeline from payment review and kitchen preparation through pickup and drop-off confirmation.",
  },
  {
    question: "What does 'Support is handling this delivery' mean?",
    answer:
      "It means our team is actively reviewing a reported issue on your delivery. Your real delivery status remains visible underneath, and the notice clears once support resolves it.",
  },
  {
    question: "How do I report a missing item or late rider?",
    answer:
      "Open the order in tracking and use Report an issue to send the details directly to our support team with your order code attached.",
  },
];
