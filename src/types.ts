export type AppView =
  | "home"
  | "menu"
  | "checkout"
  | "payment"
  | "tracking"
  | "orders"
  | "account";

export type PaymentMethod = "TELEBIRR" | "CBE";

export type PaymentStatus =
  | "AWAITING_PROOF"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REJECTED";

export type OrderStatus =
  | "PAYMENT_PENDING"
  | "SUBMITTED"
  | "ACCEPTED"
  | "PREPARING"
  | "READY_FOR_RIDER"
  | "DRIVER_ASSIGNED"
  | "DRIVER_EN_ROUTE"
  | "ARRIVED_AT_PICKUP"
  | "PICKED_UP"
  | "IN_TRANSIT"
  | "ARRIVED_AT_DROPOFF"
  | "DELIVERED"
  | "COMPLETED"
  | "CANCELLED"
  | "FAILED";

export interface CartLine {
  id: string;
  name: string;
  categoryLabel: string;
  priceCents: number;
  quantity: number;
  imageUrl?: string;
}

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface SavedAddress {
  id: string;
  label: string;
  address: string;
  landmark?: string;
  point: GeoPoint;
  isDefault?: boolean;
}

export interface CustomerProfile {
  name: string;
  phone: string;
  signedIn: boolean;
}

export interface OrderTimelineEvent {
  id: string;
  status: OrderStatus;
  label: string;
  detail?: string;
  createdAt: string;
}

export interface IssueReport {
  id: string;
  orderId: string;
  category: string;
  description: string;
  createdAt: string;
}

export interface PaymentProof {
  method: PaymentMethod;
  reference: string;
  receiptName: string;
  receiptSizeBytes: number;
  receiptPreviewUrl: string;
  submittedAt: string;
}

export interface OrderRecord {
  id: string;
  deliveryId?: string;
  code: string;
  idempotencyKey: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentReviewNote: string | null;
  problemFlag: boolean;
  lines: CartLine[];
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  distanceKm: number;
  dropoff: {
    label?: string;
    address: string;
    contactName: string;
    contactPhone: string;
    point: GeoPoint;
  };
  customerNote: string;
  paymentProof: PaymentProof | null;
  timeline: OrderTimelineEvent[];
  issues: IssueReport[];
  driverName?: string;
  driverPhone?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}
