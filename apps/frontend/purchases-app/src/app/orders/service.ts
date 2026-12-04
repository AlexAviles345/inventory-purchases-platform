import { apiRequest } from '@/app/api/client';
import type {
  OrdersFilters,
  OrdersStats,
  PaginatedOrders,
  PurchaseOrder,
} from '@/app/orders/types';

const ORDERS_PATH = '/api/purchases/orders';

export async function getOrdersStats(): Promise<OrdersStats> {
  const result = await apiRequest<OrdersStats>({
    method: 'GET',
    url: `${ORDERS_PATH}/stats`,
  });
  return result.data;
}

export async function listOrders(
  filters: OrdersFilters,
): Promise<PaginatedOrders> {
  const result = await apiRequest<PurchaseOrder[]>({
    method: 'GET',
    url: ORDERS_PATH,
    params: {
      page: filters.page,
      limit: filters.limit,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.requesterId ? { requesterId: filters.requesterId } : {}),
    },
  });
  if (!result.meta) {
    throw new Error('El listado de órdenes no incluyó la paginación esperada');
  }
  return { orders: result.data, meta: result.meta };
}
