import { expect, test, type Page } from '@playwright/test';

function createAccessToken(): string {
  const now = Math.floor(Date.now() / 1_000);
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({
    sub: '00000000-0000-4000-8000-000000000001',
    email: 'agent@techdistribution.test',
    role: 'PURCHASES_AGENT',
    system: 'PURCHASES',
    iat: now,
    exp: now + 900,
    iss: 'techdistribution-auth',
    aud: 'techdistribution-api',
  })}.test-signature`;
}

function sessionEnvelope() {
  return {
    error: false,
    statusCode: 200,
    message: 'Sesión iniciada exitosamente',
    data: {
      accessToken: createAccessToken(),
      tokenType: 'Bearer',
      expiresIn: 900,
    },
  };
}

async function mockRefresh(page: Page) {
  await page.route('**/api/auth/refresh', async (route) => {
    expect(route.request().headers()['x-csrf-token']).toBe('e2e-proof');
    await route.fulfill({ status: 200, json: sessionEnvelope() });
  });
}

test('inicia sesión solicitando explícitamente el sistema PURCHASES', async ({
  page,
}) => {
  await page.route('**/api/auth/login', async (route) => {
    expect(route.request().postDataJSON()).toEqual({
      email: 'agent@techdistribution.test',
      password: 'secret',
      system: 'PURCHASES',
    });
    await route.fulfill({ status: 200, json: sessionEnvelope() });
  });
  await page.goto('./login');

  await page
    .getByLabel('Correo electrónico')
    .fill('agent@techdistribution.test');
  await page.getByLabel('Contraseña').fill('secret');
  await page.getByRole('button', { name: 'Continuar' }).click();

  await expect(page.getByRole('heading', { name: 'Compras' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
});

test('restaura la sesión y propaga logout a otra ventana', async ({
  context,
}) => {
  await context.addCookies([
    {
      name: 'td_csrf',
      value: 'e2e-proof',
      url: 'http://127.0.0.1:4175/',
      sameSite: 'Strict',
    },
  ]);
  const first = await context.newPage();
  const second = await context.newPage();
  await mockRefresh(first);
  await mockRefresh(second);
  await first.route('**/api/auth/logout', async (route) => {
    expect(route.request().headers()['x-csrf-token']).toBe('e2e-proof');
    await route.fulfill({
      status: 200,
      json: {
        error: false,
        statusCode: 200,
        message: 'Sesión cerrada exitosamente',
        data: null,
      },
    });
  });

  await Promise.all([first.goto('./'), second.goto('./')]);
  await expect(first.getByRole('heading', { name: 'Compras' })).toBeVisible();
  await expect(second.getByRole('heading', { name: 'Compras' })).toBeVisible();

  await first.getByRole('button', { name: 'Cerrar sesión' }).click();

  await expect(
    first.getByRole('heading', { name: 'Inicia sesión' }),
  ).toBeVisible();
  await expect(
    second.getByRole('heading', { name: 'Inicia sesión' }),
  ).toBeVisible();
});
