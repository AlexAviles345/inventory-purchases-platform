import { ShoppingCart } from 'lucide-react';

import { PwaStatus } from '@/app/PwaStatus';

export function App() {
  return (
    <main className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100">
      <section className="mx-auto max-w-5xl rounded-3xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
        <div className="mb-8 flex size-14 items-center justify-center rounded-2xl bg-cyan-400 text-slate-950">
          <ShoppingCart aria-hidden="true" />
        </div>
        <p className="text-sm font-semibold tracking-[0.24em] text-cyan-300 uppercase">
          TechDistribution
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight">Compras</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-300">
          Proyecto independiente para capturar, revisar y controlar órdenes de
          compra.
        </p>
        <div className="mt-10 rounded-2xl border border-slate-700 bg-slate-950/50 p-5">
          <p className="font-medium">Base de la aplicación lista</p>
          <p className="mt-2 text-sm text-slate-400">
            La sesión y los módulos de Compras se incorporan en las siguientes
            fases.
          </p>
        </div>
      </section>
      <PwaStatus />
    </main>
  );
}
