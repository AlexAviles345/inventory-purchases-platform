import type { OrderStatus } from '@/app/orders/types';

const LABELS: Record<OrderStatus, string> = {
  DRAFT: 'Borrador',
  SUBMITTED: 'Enviada',
  CANCELLED: 'Cancelada',
};

const STYLES: Record<OrderStatus, string> = {
  DRAFT: 'border-amber-300/30 bg-amber-400/10 text-amber-200',
  SUBMITTED: 'border-cyan-300/30 bg-cyan-400/10 text-cyan-200',
  CANCELLED: 'border-slate-500/40 bg-slate-700/40 text-slate-300',
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${STYLES[status]}`}
    >
      {LABELS[status]}
    </span>
  );
}
