import { useEffect, useState } from 'react';

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
}

export function PwaControls() {
  const [offline, setOffline] = useState(!navigator.onLine);
  const [install, setInstall] = useState<InstallPrompt>();
  const [waiting, setWaiting] = useState<ServiceWorker>();
  const [otherWindows, setOtherWindows] = useState(false);

  useEffect(() => {
    const connection = () => setOffline(!navigator.onLine);
    const prompt = (event: Event) => {
      event.preventDefault();
      setInstall(event as InstallPrompt);
    };
    const installed = () => setInstall(undefined);
    window.addEventListener('online', connection);
    window.addEventListener('offline', connection);
    window.addEventListener('beforeinstallprompt', prompt);
    window.addEventListener('appinstalled', installed);
    return () => {
      window.removeEventListener('online', connection);
      window.removeEventListener('offline', connection);
      window.removeEventListener('beforeinstallprompt', prompt);
      window.removeEventListener('appinstalled', installed);
    };
  }, []);

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    const workers = navigator.serviceWorker;
    let disposed = false;
    let registration: ServiceWorkerRegistration | undefined;
    let installing: ServiceWorker | null = null;
    const changed = () => {
      if (registration?.waiting && workers.controller)
        setWaiting(registration.waiting);
    };
    const found = () => {
      installing?.removeEventListener('statechange', changed);
      installing = registration?.installing ?? null;
      installing?.addEventListener('statechange', changed);
      changed();
    };
    const message = (event: MessageEvent) => {
      if (event.data === 'CLOSE_OTHER_WINDOWS') setOtherWindows(true);
    };
    workers.addEventListener('message', message);
    void workers
      .register('/sw.js')
      .then((result) => {
        if (disposed) return;
        registration = result;
        registration.addEventListener('updatefound', found);
        found();
      })
      .catch(console.error);
    return () => {
      disposed = true;
      workers.removeEventListener('message', message);
      registration?.removeEventListener('updatefound', found);
      installing?.removeEventListener('statechange', changed);
    };
  }, []);

  if (!offline && !install && !waiting) return null;
  return (
    <aside className="fixed bottom-3 right-3 z-50 grid gap-2 rounded-lg border bg-background p-3 text-sm shadow">
      {offline && (
        <p role="status">Sin conexión. Reconéctate para enviar cambios.</p>
      )}
      {install && (
        <button
          onClick={() => {
            void install.prompt();
            setInstall(undefined);
          }}
        >
          Instalar aplicación
        </button>
      )}
      {waiting && (
        <>
          <p>
            {otherWindows
              ? 'Cierra las otras ventanas de la app antes de actualizar.'
              : 'Actualización disponible. Guarda tu trabajo antes de continuar.'}
          </p>
          <button
            onClick={() => {
              navigator.serviceWorker.addEventListener(
                'controllerchange',
                () => location.reload(),
                { once: true },
              );
              waiting.postMessage('UPDATE');
            }}
          >
            Actualizar
          </button>
        </>
      )}
    </aside>
  );
}
