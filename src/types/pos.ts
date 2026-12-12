export type StoreCategory =
  | 'Frescos y Lácteos'
  | 'Bebidas'
  | 'Almacén y Despensa'
  | 'General';

export type PaymentMethod = 'cash' | 'debit' | 'transfer' | 'credit';

export type DollarType = 'oficial' | 'blue';

export interface DummyProduct {
  id: number;
  title: string;
  description: string;
  category: string;
  price: number;
  discountPercentage: number;
  stock: number;
  tags?: string[];
  brand?: string;
  sku?: string;
  thumbnail: string;
}

export interface DummyProductsResponse {
  products: DummyProduct[];
  total: number;
  skip: number;
  limit: number;
}

export interface PosProduct {
  id: number;
  title: string;
  sku: string;
  category: StoreCategory;
  priceUsd: number;
  discountPercentage: number;
  discountedPriceUsd: number;
  stock: number;
  initialStock: number;
  thumbnail: string;
}

export interface CartItem {
  product: PosProduct;
  quantity: number;
}

export interface DolarApiItem {
  moneda: string;
  casa: string;
  nombre: string;
  compra: number | null;
  venta: number | null;
  fechaActualizacion: string;
}

export interface SaleLineItem {
  productId: number;
  sku: string;
  title: string;
  quantity: number;
  unitPriceUsd: number;
  discountPercentage: number;
  lineSubtotalUsd: number;
}

export interface SaleTicket {
  id: string;
  ticketNumber: number;
  createdAt: string;
  items: SaleLineItem[];
  paymentMethod: PaymentMethod;
  paymentModifierPercent: number;
  subtotalUsd: number;
  totalUsd: number;
  totalArs: number;
  exchangeRateUsed: number;
  amountPaidArs?: number;
  changeArs?: number;
}

export interface ShiftSummary {
  totalArs: number;
  totalUsd: number;
  ticketCount: number;
  averageTicketArs: number;
  byPaymentMethod: Record<PaymentMethod, number>;
}