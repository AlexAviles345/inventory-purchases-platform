import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { App } from '@/app/App';

describe('App de Compras', () => {
  it('identifica el proyecto independiente', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Compras' })).toBeVisible();
    expect(screen.getByText('Base de la aplicación lista')).toBeVisible();
  });

  it('avisa cuando el navegador queda sin conexión', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

    render(<App />);

    expect(screen.getByRole('status')).toHaveTextContent('Sin conexión');
  });
});
