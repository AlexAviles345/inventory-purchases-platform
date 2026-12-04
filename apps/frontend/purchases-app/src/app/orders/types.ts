import type { PaginationMeta } from '@/app/api/types';

export const ORDER_STATUSES = ['DRAFT', 'SUBMITTED', 'CANCELLED'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface PurchaseOrderLine {
  id: string;
  position: number;
  productId: string;
  skuSnapshot: string;
  nameSnapshot: string;
  unit: string;
  quantity: number;
  unitPrice: string;
  lineTotal: string;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseOrder {
  id: string;
  requesterId: string;
  supplierName: string;
  currency: 'MXN';
  status: OrderStatus;
  totalAmount: string;
  version: number;
  lastModifiedBy: string;
  submittedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  lines: PurchaseOrderLine[];
}

export interface OrdersFilters {
  page: number;
  limit: number;
  status?: OrderStatus;
  requesterId?: string;
}

export interface PaginatedOrders {
  orders: PurchaseOrder[];
  meta: PaginationMeta;
}

export interface TopSupplierStat {
  supplierName: string;
  orderCount: number;
  totalAmount: string;
}

export interface OrdersStats {
  totalOrders: number;
  draftOrders: number;
  submittedOrders: number;
  cancelledOrders: number;
  submittedAmount: string;
  draftAmount: string;
  currency: 'MXN';
  topSuppliers: TopSupplierStat[];
}

export function isOrderStatus(value: string | null): value is OrderStatus {
  return Boolean(
    value && (ORDER_STATUSES as readonly string[]).includes(value),
  );
}
