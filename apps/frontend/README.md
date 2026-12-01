# TechDistribution — Frontend Web

Aplicación web empresarial unificada (SPA monolítica modular) sobre **React 19, TypeScript 5, Vite 6, Tailwind CSS v4 y `shadcn/ui`**, diseñada para operar los dominios de **Administración (`auth`)**, **Inventario (`inventory`)** y **Compras (`purchases`)** a través del API Gateway (`http://localhost:3000` en desarrollo y `/` detrás de Nginx en despliegue).

**Estado:** Fases 1 a 6 completadas. La aplicación incluye Compras, Inventario, Administración, sesión renovable, pruebas Vitest/MSW y Playwright, imagen Docker multi-stage, Nginx Edge y validación en GitHub Actions. Auth implementa login, refresh/logout, usuarios y sistemas; Inventory continúa condicionado a la implementación de sus rutas de negocio.

## Inicio local

Requisitos: Node.js 24.x y npm 11.x. Desde esta carpeta:

```bash
npm ci
npm run dev
```

La aplicación queda disponible en <http://localhost:5173>. En desarrollo, Vite reenvía las solicitudes a `/api/**` hacia `API_PROXY_TARGET` o, si no se define, hacia `http://localhost:3000`.

El login por correo y contraseña es el flujo normal. El acceso manual mediante un JWT está oculto por defecto y se reserva para diagnosticar módulos aislados sin Auth. Para habilitarlo temporalmente, define `VITE_ENABLE_DEV_TOKEN_ACCESS=true` en `.env`; nunca se muestra en builds de producción.

El access token vive únicamente en memoria. Auth entrega el refresh token opaco en una cookie `HttpOnly`; al recargar, la SPA usa la cookie CSRF legible para rotarlo y reconstruir la sesión sin guardar tokens en `localStorage` o `sessionStorage`. Cerrar sesión revoca la familia en Auth antes de limpiar el estado local.

También puede iniciarse junto con todos los backends mediante `npm run dev` desde la raíz del repositorio.

| Comando                 | Acción                                                     |
| ----------------------- | ---------------------------------------------------------- |
| `npm run dev`           | Inicia Vite en modo desarrollo y conserva el puerto `5173` |
| `npm run build`         | Ejecuta TypeScript y genera el bundle de producción        |
| `npm run typecheck`     | Valida tipos sin generar el bundle                         |
| `npm run lint`          | Ejecuta ESLint sin admitir advertencias                    |
| `npm run format:check`  | Comprueba el formato con Prettier                          |
| `npm run format`        | Aplica el formato de Prettier                              |
| `npm run preview`       | Sirve localmente el bundle generado                        |
| `npm test`              | Ejecuta pruebas unitarias y de integración con Vitest/MSW  |
| `npm run test:coverage` | Genera cobertura V8 en `coverage/`                         |
| `npm run test:e2e`      | Compila y ejecuta los recorridos Playwright en Chromium    |

Antes de la primera ejecución E2E instala Chromium con `npx playwright install chromium`. En CI se instala también el conjunto de dependencias del sistema.

## Docker y Nginx Edge

`apps/frontend/Dockerfile` genera el bundle con Node 24 y lo sirve desde Nginx sin privilegios en el puerto interno `8080`. Desde la raíz, con el Gateway ya disponible en `localhost:3000`:

```bash
npm run dev:edge
```

El edge queda en <http://localhost:8088>, entrega el frontend en `/` y reenvía `/api/**`, `/health/**` y `/docs` al Gateway. `npm run dev:edge:down` detiene el perfil.

## Base compartida implementada

- `src/app/shared/components/ui/`: primitivas reutilizables de `shadcn/ui`.
- `src/app/shared/types/`: envolturas HTTP, detalles de validación, metadatos de paginación y códigos de error.
- `src/app/shared/utils/`: clases CSS, dinero decimal exacto `(18, 2)` y fechas ISO 8601 UTC.
- `src/app/globals.css`: tokens semánticos para los temas claro y oscuro.

## Documentación y Planificación

### Plan de implementación PWA

**Alcance previsto.** La misma aplicación React/Vite se podrá instalar y abrir desde el escritorio o la pantalla de inicio. La primera versión offline mostrará el estado de conexión y permitirá reintentar. El catálogo cambia con los ajustes de stock, las órdenes tienen transiciones de estado y los permisos pueden revocarse. Por eso las consultas y escrituras de negocio seguirán en línea.

1. **Identidad e instalación.** Añadir a `public/` un manifiesto enlazado desde `index.html`, con identidad estable (`id`, `start_url` y `scope` en `/` para el despliegue actual), nombre TechDistribution, nombre corto, idioma español, colores y `display: standalone`. Preparar iconos PNG de 192 y 512 px, una variante maskable y un icono para la pantalla de inicio de iOS. Ofrecer «Instalar» cuando el navegador exponga el evento de instalación y documentar «Añadir a pantalla de inicio» para Safari. Verificar que abrir la app instalada pasa por la restauración de sesión y los guards existentes.
2. **Service worker y caché.** Integrar la generación de un worker con Workbox en el build de Vite. Registrarlo desde el frontend en producción, con alcance raíz, y probarlo con el build de preview en localhost. Aplicar la política siguiente mediante una lista explícita de recursos públicos.

   | Recurso | Política prevista |
   | --- | --- |
   | Página pública `/offline.html` e iconos de instalación | Precargar por revisión. La página debe funcionar sin React, fuentes externas ni datos de usuario. |
   | JS y CSS con hash de `/assets/` | Servir desde caché los recursos del build precargados. Aprovechar el nombre por contenido y la política HTTP `immutable` existente. |
   | Navegaciones de la SPA e `index.html` | Consultar la red. Ante un fallo de conexión en una navegación de la SPA, devolver la página offline. Respetar los estados HTTP del servidor y el `no-store` del HTML de entrada. |
   | `/api/**`, `/health`, `/docs` y sus subrutas | Pasar directamente a red, antes de cualquier fallback. Esto incluye login, refresh, logout y toda respuesta de administración, compras o inventario. |
   | Mutaciones y peticiones con `Authorization` | Solo red. Excluir de Cache Storage, de colas de sincronización y de reenvíos automáticos del worker. |

3. **Sesión, permisos y experiencia sin red.** Mantener el access token en memoria y la cookie de refresh HttpOnly bajo control de Auth. No persistir respuestas de React Query, tokens ni datos de negocio en Cache Storage o IndexedDB. Mantener los guards por sistema y rol y limpiar los datos de sesión al salir o cambiar de usuario. Si se pierde la conexión con la app abierta, mostrar un aviso, impedir nuevos envíos y tratar los fallos de red por separado de un 401. Si se corta la red durante una creación de orden, conservar la clave de idempotencia del intento para el reintento explícito. Confirmar el cierre de sesión cuando Auth lo acepte. La instalación y la pantalla offline no requieren permisos de notificaciones, ubicación, cámara ni almacenamiento persistente. Si se incorpora una función que los necesite, pedir el permiso desde esa acción y mantener una alternativa al denegarlo.
4. **Publicación y actualización.** Servir frontend y API bajo el mismo origen HTTPS en producción. En `nginx.frontend.conf` definir ubicaciones exactas para el worker y el manifiesto, con MIME correcto, revalidación y 404 si faltan. El fallback SPA no debe entregar HTML en su lugar. Verificar desde Nginx Edge los encabezados efectivos, la CSP y el `no-store` de la API. Versionar las cachés con un prefijo propio. Al quedar una versión en espera, ofrecer «Actualizar» y recargar tras aceptación, cuando el usuario haya guardado su trabajo. Conservar los assets que aún necesiten pestañas abiertas durante el despliegue y retirar solo cachés obsoletas de esta app. Preparar y ensayar un rollback que actualice el worker en la misma URL.
5. **Aceptación y CI.** Añadir un escenario Playwright sobre el build de producción, esperar a que el worker controle la página y cortar la red. Comprobar la apertura directa de una ruta interna, el aviso offline y la recuperación al reintentar en línea. Revisar Cache Storage tras login, consultas, logout y cambio de cuenta. Una petición API sin red debe fallar como tal y ninguna orden debe enviarse al reconectar por sí sola. Probar la actualización entre dos builds con un formulario abierto. Ejecutar estas pruebas en el job frontend de GitHub Actions y validar instalación, iconos y arranque standalone en Android e iOS antes del despliegue.

- **Contrato general del servicio:** [`docs/services/frontend-web/frontend-web.md`](../../docs/services/frontend-web/frontend-web.md)
- **Plan de implementación por fases y arquitectura modular:** [`docs/services/frontend-web/frontend-implementation-plan.md`](../../docs/services/frontend-web/frontend-implementation-plan.md)
- **Estándar de respuestas HTTP:** [`docs/standards/api-responses.md`](../../docs/standards/api-responses.md)
- **Estándar de access tokens y sesiones:** [`docs/standards/jwt-and-sessions.md`](../../docs/standards/jwt-and-sessions.md)

## Resumen de fases de implementación

1. **Fase 1 — completada:** Scaffold React + TypeScript + Vite, Tailwind CSS v4, primitivas `shadcn/ui`, tipos de envoltura HTTP y utilidades de dinero exacto (`decimal.js`) en `src/app/shared/`.
2. **Fase 2 — completada y ampliada:** Cliente HTTP con interceptores (`Authorization`, cookies, `Idempotency-Key`, `X-Request-Id` y reintentos ante `409 PROJECTION_NOT_READY`), store de sesión multi-permiso (`Zustand`), restauración/rotación con refresh `HttpOnly`, login unificado con emisión automática por sistemas asignados, barra lateral dinámica basada en permisos, logout revocable y shell `modules/layout.tsx`.
3. **Fase 3 — completada:** Módulo de Compras (`modules/purchases/orders`) — listado paginado, alta/edición maestro-detalle de hasta 100 líneas, snapshots históricos, transiciones `submit`/`cancel` e historial auditable.
4. **Fase 4 — completada en frontend:** Módulo de Inventario (`modules/inventory/products`) — catálogo paginado, creación de productos, ajustes de stock con motivo saneado, desactivación lógica con `expectedVersion` y selector buscable para las líneas de Compras. El backend de Inventory aún debe implementar los endpoints para habilitar el recorrido extremo a extremo.
5. **Fase 5 — completada en frontend:** Módulo de Administración (`modules/administration`) — catálogo paginado, alta y actualización de usuarios, matriz de asignaciones `{ system, role }`, desactivación protegida, control optimista y configuración de TTL por sistema.
6. **Fase 6 — completada:** Suite Vitest/Testing Library/MSW, recorridos Playwright de autenticación, RBAC y flujo Inventario → Compras, `Dockerfile` multi-stage sin root, Nginx Edge, perfiles Compose y job frontend en GitHub Actions.
