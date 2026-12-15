export type PaymentStatus = "paid" | "partial" | "pending";

export type WorkTag = "cotizacion" | "orden_trabajo";
export type CotizacionStatus = "pendiente" | "aceptada" | "rechazada" | "vencida" | "convertida";
export type TipoPago = "contado" | "qr";
export type Comprobante = "factura" | "sin_factura";

export type ProductionStatus =
  | "received"
  | "design"
  | "plate"
  | "printing"
  | "finishing"
  | "ready"
  | "delivered";

export const PRODUCTION_STAGES: ProductionStatus[] = [
  "received",
  "design",
  "plate",
  "printing",
  "finishing",
  "ready",
  "delivered",
];

export interface OrderFinishing {
  numbered?: { from: number; to: number };
  copies?: number;
  glued?: boolean;
  perforated?: boolean;
}

export interface OrderItem {
  id: string;
  detail: string;
  description?: string;
  quantity: number;
  price_unit: number;
  delivery_date?: string;
}

export interface Order {
  id: string;
  order_number: number;
  account_id: string;
  created_at: string;
  delivery_date: string;
  production_status: ProductionStatus;
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  product_type?: string;
  description: string;
  quantity?: number;
  size?: string;
  material?: string;
  colors?: string;
  finishing: OrderFinishing;
  operator_notes?: string;
  internal_notes?: string;
  price_total: number;
  payment_status: PaymentStatus;
  payment_advance?: number;
  order_type?: "trabajo" | "entrega" | "cotizacion";
  delivered_quantity?: number;
  order_date?: string;
  items?: OrderItem[];
  tag?: WorkTag;
  cotizacion_status?: CotizacionStatus;
  tipo_pago?: TipoPago;
  comprobante?: Comprobante;
  vigencia_date?: string;
  converted_at?: string;
}

export const MOCK_ACCOUNT_ID = "mock-account-001";
