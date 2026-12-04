import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { App } from '@/app/App';
import { PwaStatus } from '@/app/PwaStatus';
import { useSessionStore } from '@/app/session/store';
import { createAccessToken } from '@/test/token-fixture';

function renderApp() {
  useSessionStore.getState().installBundle(createAccessToken());
  return render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );
}

describe('App de Compras', () => {
  it('identifica el proyecto independiente', () => {
    renderApp();

    expect(screen.getByRole('heading', { name: 'Compras' })).toBeVisible();
    expect(screen.getByText('Sesión de Compras activa')).toBeVisible();
  });

  it('avisa cuando el navegador queda sin conexión', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

    render(<PwaStatus />);

    expect(screen.getByRole('status')).toHaveTextContent('Sin conexión');
  });
});
