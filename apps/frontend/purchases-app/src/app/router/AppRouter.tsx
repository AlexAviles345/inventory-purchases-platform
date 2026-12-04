import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

import { PwaStatus } from '@/app/PwaStatus';
import { PurchasesGuard } from '@/app/session/PurchasesGuard';
import { SessionBootstrap } from '@/app/session/SessionBootstrap';

const App = lazy(() =>
  import('@/app/App').then((module) => ({ default: module.App })),
);
const LoginPage = lazy(() =>
  import('@/app/auth/LoginPage').then((module) => ({
    default: module.LoginPage,
  })),
);
const NoAccessPage = lazy(() =>
  import('@/app/auth/NoAccessPage').then((module) => ({
    default: module.NoAccessPage,
  })),
);

export function AppRouter() {
  return (
    <SessionBootstrap>
      <>
        <Suspense
          fallback={
            <main className="grid min-h-screen place-items-center bg-slate-950 text-slate-100">
              <p role="status" className="text-sm text-slate-300">
                Cargando…
              </p>
            </main>
          }
        >
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/sin-acceso" element={<NoAccessPage />} />
            <Route element={<PurchasesGuard />}>
              <Route index element={<App />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <PwaStatus />
      </>
    </SessionBootstrap>
  );
}
