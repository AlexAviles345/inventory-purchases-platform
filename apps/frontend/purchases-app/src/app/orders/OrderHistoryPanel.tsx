import { Clock3, History, X } from 'lucide-react';

import { useOrderHistory } from '@/app/orders/queries';
import type {
  OrderHistoryAction,
  PurchaseOrderHistoryEntry,
} from '@/app/orders/types';
import { ApiErrorPanel } from '@/app/shared/ApiErrorPanel';
import { formatMxn, formatUtcDateTime } from '@/app/shared/format';

const ACTION_LABELS: Record<OrderHistoryAction, string> = {
  CREATED: 'Orden creada',
  UPDATED: 'Borrador actualizado',
  SUBMITTED: 'Orden enviada',
  CANCELLED: 'Orden cancelada',
};

function ChangeSummary({ entry }: { entry: PurchaseOrderHistoryEntry }) {
  const reason =
    typeof entry.changes.reason === 'string' ? entry.changes.reason : undefined;
  const supplier =
    typeof entry.changes.supplierName === 'string'
      ? entry.changes.supplierName
      : undefined;
  const total =
    typeof entry.changes.totalAmount === 'string'
      ? entry.changes.totalAmount
      : undefined;
  const lineCount =
    typeof entry.changes.lineCount === 'number'
      ? entry.changes.lineCount
      : undefined;

  if (!reason && !supplier && !total && lineCount === undefined) return null;
  return (
    <dl className="mt-4 grid gap-2 rounded-xl bg-slate-950/70 p-3 text-xs">
      {supplier && (
        <div>
          <dt className="text-slate-500">Proveedor</dt>
          <dd className="mt-0.5">{supplier}</dd>
        </div>
      )}
      {lineCount !== undefined && (
        <div>
          <dt className="text-slate-500">Líneas</dt>
          <dd className="mt-0.5">{lineCount}</dd>
        </div>
      )}
      {total && (
        <div>
          <dt className="text-slate-500">Importe</dt>
          <dd className="mt-0.5">{formatMxn(total)}</dd>
        </div>
      )}
      {reason && (
        <div>
          <dt className="text-slate-500">Motivo</dt>
          <dd className="mt-0.5 whitespace-pre-wrap">{reason}</dd>
        </div>
      )}
    </dl>
  );
}

export function OrderHistoryPanel({
  orderId,
  open,
  onClose,
}: {
  orderId: string;
  open: boolean;
  onClose: () => void;
}) {
  const historyQuery = useOrderHistory(orderId, open);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="history-title"
        onClick={(event) => event.stopPropagation()}
        className="ml-auto h-full w-full max-w-xl overflow-y-auto border-l border-slate-700 bg-slate-900 p-5 shadow-2xl sm:p-6"
      >
        <header className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-cyan-300">
              <History className="size-5" />
              <p className="text-sm font-semibold">Auditoría</p>
            </div>
            <h2 id="history-title" className="mt-2 text-2xl font-semibold">
              Historial de la orden
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Movimientos ordenados por versión.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar historial"
            className="rounded-xl border border-slate-700 p-2"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="mt-6 space-y-4">
          {historyQuery.isLoading && (
            <div role="status" className="space-y-3">
              <span className="sr-only">Cargando historial</span>
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-36 animate-pulse rounded-2xl bg-slate-800"
                />
              ))}
            </div>
          )}
          {historyQuery.error && (
            <ApiErrorPanel
              error={historyQuery.error}
              onRetry={() => void historyQuery.refetch()}
            />
          )}
          {historyQuery.data?.length === 0 && (
            <p className="rounded-2xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">
              La orden todavía no tiene movimientos registrados.
            </p>
          )}
          {historyQuery.data?.map((entry) => (
            <article
              key={entry.id}
              className="rounded-2xl border border-slate-700 bg-slate-950/40 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">
                    {ACTION_LABELS[entry.action]}
                  </h3>
                  <p className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                    <Clock3 className="size-3.5" />
                    {formatUtcDateTime(entry.createdAt)}
                  </p>
                </div>
                <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs">
                  Versión {entry.orderVersion}
                </span>
              </div>
              <p className="mt-4 text-sm text-slate-300">
                {entry.fromStatus ?? 'Sin estado'} → {entry.toStatus}
              </p>
              <ChangeSummary entry={entry} />
              <dl className="mt-4 grid gap-2 text-xs text-slate-400">
                <div>
                  <dt>Realizado por</dt>
                  <dd className="mt-0.5 break-all font-mono text-slate-300">
                    {entry.actorUserId}
                  </dd>
                </div>
                <div>
                  <dt>Solicitud</dt>
                  <dd className="mt-0.5 break-all font-mono text-slate-300">
                    {entry.requestId}
                  </dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </aside>
    </div>
  );
}
