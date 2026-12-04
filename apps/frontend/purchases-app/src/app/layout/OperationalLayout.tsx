import { LayoutDashboard, LogOut, Menu, ShoppingCart, X } from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';

import { logoutSession } from '@/app/session/service';
import { useSessionStore } from '@/app/session/store';

const navigation = [
  { to: '/', label: 'Resumen', icon: LayoutDashboard, end: true },
  { to: '/ordenes', label: 'Órdenes', icon: ShoppingCart, end: false },
];

function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Navegación principal" className="grid gap-2 p-3">
      {navigation.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
              isActive
                ? 'bg-cyan-400 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`
          }
        >
          <Icon className="size-5" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

function SignOutDialog({
  open,
  pending,
  error,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  pending: boolean;
  error?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/80 p-5">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="signout-title"
        className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"
      >
        <h2 id="signout-title" className="text-xl font-semibold">
          ¿Cerrar sesión?
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">
          Se cerrará tu sesión en las aplicaciones de TechDistribution abiertas.
        </p>
        {error && (
          <p role="alert" className="mt-4 text-sm text-red-300">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={pending}
            onClick={onCancel}
            className="rounded-xl border border-slate-700 px-4 py-2 text-sm"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={onConfirm}
            className="rounded-xl bg-red-400 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-60"
          >
            {pending ? 'Cerrando…' : 'Cerrar sesión'}
          </button>
        </div>
      </section>
    </div>
  );
}

export function OperationalLayout() {
  const navigate = useNavigate();
  const session = useSessionStore((state) => state.sessions.PURCHASES);
  const clear = useSessionStore((state) => state.clear);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signOutPending, setSignOutPending] = useState(false);
  const [signOutError, setSignOutError] = useState<string>();

  const signOut = async () => {
    setSignOutPending(true);
    setSignOutError(undefined);
    try {
      await logoutSession();
      clear();
      navigate('/login', { replace: true });
    } catch (error) {
      setSignOutError(
        error instanceof Error ? error.message : 'No fue posible cerrar sesión',
      );
    } finally {
      setSignOutPending(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="hidden border-r border-slate-800 bg-slate-950 lg:fixed lg:inset-y-0 lg:block lg:w-68">
        <div className="flex h-20 items-center gap-3 border-b border-slate-800 px-5">
          <span className="grid size-10 place-items-center rounded-xl bg-cyan-400 font-bold text-slate-950">
            TD
          </span>
          <div>
            <p className="font-semibold">TechDistribution</p>
            <p className="text-xs text-slate-500">Compras</p>
          </div>
        </div>
        <Navigation />
      </aside>

      <div className="min-w-0 lg:col-start-2">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-800 bg-slate-950/95 px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            className="rounded-xl border border-slate-700 p-2 lg:hidden"
            aria-label="Abrir navegación"
            onClick={() => setMobileOpen(true)}
          >
            <Menu />
          </button>
          <div className="ml-auto flex items-center gap-4">
            <div className="hidden text-right sm:block">
              <p className="max-w-64 truncate text-sm font-medium">
                {session?.claims.email}
              </p>
              <p className="text-xs text-slate-500">
                {session?.claims.role === 'ADMIN'
                  ? 'Administrador'
                  : 'Agente de compras'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSignOutOpen(true)}
              className="flex items-center gap-2 rounded-xl border border-slate-700 px-3 py-2 text-sm"
            >
              <LogOut className="size-4" />
              <span className="hidden sm:inline">Cerrar sesión</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-slate-950/80 lg:hidden">
          <aside className="h-full w-72 border-r border-slate-800 bg-slate-950 shadow-2xl">
            <div className="flex h-20 items-center justify-between border-b border-slate-800 px-4">
              <span className="font-semibold">TechDistribution Compras</span>
              <button
                type="button"
                aria-label="Cerrar navegación"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-2"
              >
                <X />
              </button>
            </div>
            <Navigation onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <SignOutDialog
        open={signOutOpen}
        pending={signOutPending}
        error={signOutError}
        onCancel={() => setSignOutOpen(false)}
        onConfirm={() => void signOut()}
      />
    </div>
  );
}
