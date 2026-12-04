import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { getOrdersStats, listOrders } from '@/app/orders/service';
import type { OrdersFilters } from '@/app/orders/types';

export const orderQueryKeys = {
  all: ['purchase-orders'] as const,
  stats: () => [...orderQueryKeys.all, 'stats'] as const,
  lists: () => [...orderQueryKeys.all, 'list'] as const,
  list: (filters: OrdersFilters) =>
    [...orderQueryKeys.lists(), filters] as const,
};

export function useOrdersStats() {
  return useQuery({
    queryKey: orderQueryKeys.stats(),
    queryFn: getOrdersStats,
  });
}

export function useOrdersList(filters: OrdersFilters) {
  return useQuery({
    queryKey: orderQueryKeys.list(filters),
    queryFn: () => listOrders(filters),
    placeholderData: keepPreviousData,
  });
}
