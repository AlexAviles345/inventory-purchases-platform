import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { AppRouter } from '@/app/router/AppRouter';
import { useSessionStore } from '@/app/session/store';
import { mockApiServer } from '@/test/server';
import { createAccessToken } from '@/test/token-fixture';

describe('rutas de sesión', () => {
  it('envía al login cuando no existe una sesión', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRouter />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Inicia sesión' }),
    ).toBeVisible();
  });

  it('muestra sin acceso cuando la sesión no incluye PURCHASES', async () => {
    useSessionStore
      .getState()
      .installBundle(
        createAccessToken({ system: 'INVENTORY', role: 'INVENTORY_MANAGER' }),
      );
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRouter />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', {
        name: 'No tienes acceso a Compras',
      }),
    ).toBeVisible();
  });

  it('inicia sesión y conserva el access token únicamente en el store', async () => {
    const token = createAccessToken({ role: 'PURCHASES_AGENT' });
    mockApiServer.use(
      http.post('/api/auth/login', () =>
        HttpResponse.json({
          error: false,
          statusCode: 200,
          message: 'Sesión iniciada exitosamente',
          data: { accessToken: token, tokenType: 'Bearer', expiresIn: 900 },
        }),
      ),
    );
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppRouter />
      </MemoryRouter>,
    );

    await user.type(
      await screen.findByLabelText('Correo electrónico'),
      'agent@techdistribution.com',
    );
    await user.type(screen.getByLabelText('Contraseña'), 'secret');
    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(
      await screen.findByRole('heading', { name: 'Compras' }),
    ).toBeVisible();
    expect(useSessionStore.getState().sessions.PURCHASES?.accessToken).toBe(
      token,
    );
    expect(localStorage).toHaveLength(0);
    expect(sessionStorage).toHaveLength(0);
  });
});
