import {
  Ban,
  CircleDollarSign,
  FileCheck2,
  FileClock,
  Files,
  ShoppingCart,
  TrendingUp,
  WalletCards,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { useOrdersList, useOrdersStats } from '@/app/orders/queries';
import { ApiErrorPanel } from '@/app/shared/ApiErrorPanel';
import { StatusBadge } from '@/app/shared/StatusBadge';
import { formatMxn, formatUtcDateTime } from '@/app/shared/format';

const RECENT_FILTERS = { page: 1, limit: 5 } as const;

function LoadingCards() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" role="status">
      <span className="sr-only">Cargando estadísticas</span>
      {[0, 1, 2, 3].map((item) => (
        <div
          key={item}
          className="h-28 animate-pulse rounded-2xl border border-slate-800 bg-slate-900"
        />
      ))}
    </div>
  );
}

export function DashboardPage() {
  const statsQuery = useOrdersStats();
  const recentQuery = useOrdersList(RECENT_FILTERS);

  const cards = statsQuery.data
    ? [
        {
          label: 'Órdenes totales',
          value: String(statsQuery.data.totalOrders),
          icon: Files,
        },
        {
          label: 'Borradores',
          value: String(statsQuery.data.draftOrders),
          icon: FileClock,
        },
        {
          label: 'Enviadas',
          value: String(statsQuery.data.submittedOrders),
          icon: FileCheck2,
        },
        {
          label: 'Canceladas',
          value: String(statsQuery.data.cancelledOrders),
          icon: Ban,
        },
        {
          label: 'Importe enviado',
          value: formatMxn(statsQuery.data.submittedAmount),
          icon: CircleDollarSign,
        },
        {
          label: 'Importe en borradores',
          value: formatMxn(statsQuery.data.draftAmount),
          icon: WalletCards,
        },
      ]
    : [];

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold text-cyan-300">Centro de compras</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Resumen</h1>
        <p className="mt-2 max-w-2xl text-slate-400">
          Indicadores de las órdenes que puedes consultar según tu rol.
        </p>
      </header>

      {statsQuery.isLoading && <LoadingCards />}
      {statsQuery.error && (
        <ApiErrorPanel
          error={statsQuery.error}
          onRetry={() => void statsQuery.refetch()}
        />
      )}
      {statsQuery.data && (
        <section
          aria-label="Estadísticas de órdenes"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {cards.map(({ label, value, icon: Icon }) => (
            <article
              key={label}
              className="rounded-2xl border border-slate-800 bg-slate-900 p-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-slate-400">{label}</p>
                  <p className="mt-2 text-2xl font-semibold">{value}</p>
                </div>
                <span className="grid size-10 place-items-center rounded-xl bg-cyan-400/10 text-cyan-300">
                  <Icon className="size-5" />
                </span>
              </div>
            </article>
          ))}
        </section>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-semibold">Órdenes recientes</h2>
              <p className="mt-1 text-sm text-slate-400">
                Últimos registros disponibles.
              </p>
            </div>
            <Link
              to="/ordenes"
              className="rounded-xl border border-slate-700 px-3 py-2 text-sm font-medium"
            >
              Ver todas
            </Link>
          </div>
          {recentQuery.isLoading && (
            <p role="status" className="mt-6 text-sm text-slate-400">
              Cargando órdenes…
            </p>
          )}
          {recentQuery.error && (
            <div className="mt-5">
              <ApiErrorPanel
                error={recentQuery.error}
                onRetry={() => void recentQuery.refetch()}
              />
            </div>
          )}
          {recentQuery.data && recentQuery.data.orders.length === 0 && (
            <div className="mt-6 rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">
              Aún no hay órdenes registradas.
            </div>
          )}
          {recentQuery.data && recentQuery.data.orders.length > 0 && (
            <div className="mt-5 divide-y divide-slate-800">
              {recentQuery.data.orders.map((order) => (
                <Link
                  key={order.id}
                  to={`/ordenes/${order.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div>
                    <p className="font-medium">{order.supplierName}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatUtcDateTime(order.updatedAt)} ·{' '}
                      {order.lines.length} línea(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm">
                      {formatMxn(order.totalAmount)}
                    </span>
                    <StatusBadge status={order.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center gap-2">
            <TrendingUp className="size-5 text-cyan-300" />
            <h2 className="font-semibold">Principales proveedores</h2>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Importe de órdenes no canceladas.
          </p>
          {statsQuery.data?.topSuppliers.length === 0 && (
            <div className="mt-6 rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">
              Sin datos de proveedores todavía.
            </div>
          )}
          {statsQuery.data && statsQuery.data.topSuppliers.length > 0 && (
            <div className="mt-5 space-y-3">
              {statsQuery.data.topSuppliers.map((supplier) => (
                <div
                  key={supplier.supplierName}
                  className="flex items-center justify-between gap-4 rounded-xl bg-slate-950/60 p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {supplier.supplierName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {supplier.orderCount} orden(es)
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-sm">
                    {formatMxn(supplier.totalAmount)}
                  </span>
                </div>
              ))}
            </div>
          )}
          {!statsQuery.data && !statsQuery.isLoading && (
            <div className="mt-6 flex items-center gap-3 text-sm text-slate-500">
              <ShoppingCart className="size-5" /> Información no disponible.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
