import { useEffect, useState } from 'react';

export function PwaStatus() {
  const [offline, setOffline] = useState(() => !navigator.onLine);

  useEffect(() => {
    const updateConnection = () => setOffline(!navigator.onLine);
    window.addEventListener('online', updateConnection);
    window.addEventListener('offline', updateConnection);
    return () => {
      window.removeEventListener('online', updateConnection);
      window.removeEventListener('offline', updateConnection);
    };
  }, []);

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    void navigator.serviceWorker
      .register('/compras/sw.js', { scope: '/compras/' })
      .catch(console.error);
  }, []);

  if (!offline) return null;

  return (
    <aside
      className="fixed right-4 bottom-4 rounded-xl border border-amber-400/40 bg-slate-900 px-4 py-3 text-sm shadow-xl"
      role="status"
    >
      Sin conexión. Reconéctate para consultar o enviar cambios.
    </aside>
  );
}
