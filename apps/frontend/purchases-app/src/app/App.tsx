import { LogOut, ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { logoutSession } from '@/app/session/service';
import { useSessionStore } from '@/app/session/store';

export function App() {
  const navigate = useNavigate();
  const session = useSessionStore((state) => state.sessions.PURCHASES);
  const clear = useSessionStore((state) => state.clear);
  const [logoutError, setLogoutError] = useState<string>();

  const logout = async () => {
    setLogoutError(undefined);
    try {
      await logoutSession();
      clear();
      navigate('/login', { replace: true });
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : 'No fue posible cerrar sesión',
      );
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100">
      <section className="mx-auto max-w-5xl rounded-3xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="mb-8 flex size-14 items-center justify-center rounded-2xl bg-cyan-400 text-slate-950">
            <ShoppingCart aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-sm"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Cerrar sesión
          </button>
        </div>
        <p className="text-sm font-semibold tracking-[0.24em] text-cyan-300 uppercase">
          TechDistribution
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight">Compras</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-300">
          Proyecto independiente para capturar, revisar y controlar órdenes de
          compra.
        </p>
        <p className="mt-4 text-sm text-slate-400">
          Sesión: {session?.claims.email} · {session?.claims.role}
        </p>
        <div className="mt-10 rounded-2xl border border-slate-700 bg-slate-950/50 p-5">
          <p className="font-medium">Sesión de Compras activa</p>
          <p className="mt-2 text-sm text-slate-400">
            Los módulos operativos de órdenes se incorporan en la siguiente
            fase.
          </p>
        </div>
        {logoutError && (
          <p className="mt-4 text-sm text-red-300" role="alert">
            {logoutError}
          </p>
        )}
      </section>
    </main>
  );
}
