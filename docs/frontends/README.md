# Plan: tres frontends sobre la misma plataforma

Estado: **propuesta para revisión**. Nada de este plan está implementado.

Hoy `apps/frontend` es una sola SPA modular que reúne Panel, Administración,
Inventario y Compras. Este plan conserva esa app como consola de administración
y agrega dos apps por dominio para los usuarios operativos. El backend sigue
siendo el mismo: el Gateway, los tokens por sistema, las proyecciones y los
contratos de respuesta no cambian. Solo se agregan unos endpoints de lectura y
uno de autoservicio, descritos en [endpoints nuevos](new-endpoints.md).

| App | Ruta pública | Usuarios | Sistema JWT | Plan |
| --- | --- | --- | --- | --- |
| Consola de administración (la actual) | `/` | `ADMIN` y, durante la transición, todos | Todos los asignados | Este documento |
| App de Inventario | `/inventario/` | `INVENTORY_MANAGER` y `ADMIN` con asignación `INVENTORY` | `INVENTORY` | [inventory-app](inventory-app/README.md) |
| App de Compras | `/compras/` | `PURCHASES_AGENT` y `ADMIN` con asignación `PURCHASES` | `PURCHASES` | [purchases-app](purchases-app/README.md) |

Las rutas usan `/inventario/` y `/compras/` porque la consola ya ocupa
`/inventory/*` y `/purchases/*` como rutas de UI.

**Por qué separar.** Almacén y compras son usuarios distintos con tareas
distintas. Cada app se instala como PWA propia, se despliega por separado, carga
solo su dominio y puede diseñarse para su dispositivo (tablet en almacén,
escritorio en compras). La consola se queda porque Administración y el panel
principal cruzan los tres dominios.

## Lo que ya lo permite

- **Gateway por prefijo.** `/api/auth/*`, `/api/inventory/*` y `/api/purchases/*`
  sirven a cualquier cliente. No hace falta cambiar rutas ni límites.
- **Login por sistema.** `POST /api/auth/login` acepta `system` y exige que el
  usuario lo tenga asignado.
- **Roles verificados en el servidor.** Inventory y Purchases validan rol, sistema
  y usuario activo, y rechazan un token `ADMIN` si el rol proyectado bajó.
- **Errores uniformes.** El Gateway y los servicios responden con `code`; CORS
  expone `X-Request-Id` y `Retry-After`.
- **Módulos aislados.** Los módulos de la consola solo se comunican por su
  `index.ts`, así que se pueden mover a paquetes sin reescribirlos.
- **Supervisor.** [tools/project.mjs](../../tools/project.mjs) detecta cualquier
  carpeta dentro de `apps/frontend` con `package.json`.

## Decisiones de arquitectura

### 1. Un solo origen, una subruta por app

La cookie `td_refresh` es del host (sin atributo de dominio), usa
`path=/api/auth` y `SameSite=Strict`, así que la comparten todas las apps
servidas desde el mismo host. La renovación se serializa con Web Locks, pero los
locks son por origen y el origen incluye el puerto. Dos apps en `localhost:5173`
y `localhost:5174` comparten la cookie sin compartir el lock: dos refresh
simultáneos llegarían a Auth con el mismo token, Auth lo trataría como
reutilización y revocaría la sesión en todas las apps.

Por eso las tres apps se sirven bajo un solo origen, también en desarrollo:

- **Edge y producción.** Nginx enruta `/inventario/` y `/compras/` a sus
  contenedores, y `/` a la consola.
- **Desarrollo.** El navegador abre solo `http://localhost:5173`. El Vite de la
  consola hace proxy de `/inventario` hacia `5174` y de `/compras` hacia `5175`,
  con WebSocket para HMR. Cada app nueva usa `base: '/inventario/'` o
  `base: '/compras/'` y `server.hmr.clientPort: 5173`.

Descartados:

- **Subdominios.** Cada app tendría su propio login y su propia sesión, y
  requeriría CORS con credenciales.
- **Puertos distintos abiertos en el navegador.** Reproduce el riesgo de
  revocación descrito arriba.

### 2. Sesión compartida

- **Un login sirve para las tres.** Iniciar sesión en cualquier app crea la
  sesión para todas. Al cargar, cada app intenta `POST /api/auth/refresh` si
  existe `td_csrf`, y solo muestra su login si no hay sesión.
- **Login propio por app.** Cada app tiene `/login` y envía su `system`. Un
  usuario sin ese sistema recibe el 401 genérico de Auth.
- **Sin acceso.** Si la sesión existe pero `tokens[]` no trae el sistema de la
  app, la app muestra "No tienes acceso a Inventario" (o Compras) con enlaces a
  las apps que sí tiene.
- **Mismo lock en todas.** El nombre `techdistribution-auth-refresh` vive en el
  paquete compartido. Cambiarlo en una sola app reabre el riesgo de revocación.
- **Cerrar sesión cierra las tres.** Logout revoca la familia completa. Para que
  las otras apps lo sepan de inmediato, el paquete compartido publica `logout`
  en un `BroadcastChannel` (`techdistribution-session`) y cada app limpia su
  estado al recibirlo. Hoy no existe; es trabajo nuevo.
- **Selector de apps.** El encabezado enlaza a las apps según los sistemas de
  `tokens[]`, y a la consola si el rol es `ADMIN`.

### 3. Service worker por subruta

- **Un worker por app.** Cada app publica su `sw.js` bajo su base, con alcance
  igual a la base, y su propio `manifest.webmanifest` (`id`, `scope`,
  `start_url`, nombre e íconos). Así se instalan por separado.
- **Exclusión en la consola.** El worker de la consola
  ([worker.js](../../apps/frontend/scripts/worker.js)) controla todo `/`. Hay que
  agregar `inventario` y `compras` a la expresión que ya excluye `api`, `docs` y
  `health`. Si no, intercepta las navegaciones hacia las otras apps y, sin red,
  muestra la página offline de la consola.
- **Sin escrituras offline.** Ninguna app encola escrituras sin red: todas
  dependen de `expectedVersion` o `Idempotency-Key` contra el estado actual del
  servidor.

### 4. Código compartido en workspaces

`apps/frontend` pasa a ser la raíz de npm workspaces. La consola se queda donde
está para no mover su Dockerfile, su CI ni su historial:

```text
apps/frontend/                     consola y raíz de workspaces (un solo lockfile)
apps/frontend/packages/core/       cliente HTTP, sesión, guards, UI base
apps/frontend/packages/inventory/  módulo de Inventario (hoy src/app/modules/inventory)
apps/frontend/packages/purchases/  módulo de Compras (hoy src/app/modules/purchases)
apps/frontend/inventory-app/       app nueva
apps/frontend/purchases-app/       app nueva
```

- **`packages/core`.** Recibe lo que hoy está en `src/app/shared`:
  `http-client`, `gateway-api-error`, `auth-session.service`,
  `auth-session.store`, `useIdempotencyKey`, las utilidades de dinero, los
  componentes `ui/` y `data-display/`, y los guards de `src/app/router`
  (`SessionBootstrap`, `ProtectedRouteGuard`, `SystemTokenGuard`).
- **Módulos de dominio como paquetes.** La consola y la app correspondiente usan
  el mismo código mientras dure la transición, sin copias. Cada paquete exporta
  lo mismo que hoy expone su `index.ts`.
- **Una sola copia de React.** Los workspaces instalan las dependencias en un
  solo `node_modules`, así que React, Zustand y TanStack Query no se duplican
  entre paquetes.
- **Sin paso de build interno.** Los paquetes se consumen como fuente
  TypeScript; cada app los compila con su propio Vite.

Cambios que esto exige en las herramientas:

- [tools/project.mjs](../../tools/project.mjs) debe ignorar `packages/` (no
  tienen script `dev`), y [tools/setup.mjs](../../tools/setup.mjs) debe ejecutar
  `npm ci` una sola vez en `apps/frontend`, no en cada app.
- ESLint, Prettier y `.dockerignore` de la consola deben excluir las carpetas de
  las otras apps.
- El selector de productos de Compras deja de importar el de Inventario y usa el
  catálogo de Purchases ([E1](new-endpoints.md#e1-get-apipurchasesproducts)).

### 5. Infraestructura

| Pieza | Cambio |
| --- | --- |
| [Nginx edge](../../infrastructure/nginx/default.conf.template) | Upstreams `FRONTEND_INVENTORY_UPSTREAM` y `FRONTEND_PURCHASES_UPSTREAM`; `location /inventario/` y `location /compras/` antes de `location /` |
| Nginx de cada contenedor | Igual al de la consola ([nginx.frontend.conf](../../apps/frontend/nginx.frontend.conf)), con `try_files $uri $uri/ /inventario/index.html` (o `/compras/`) y `sw.js` sin caché |
| [docker-compose.edge.yml](../../docker-compose.edge.yml) | Servicios `frontend-inventory` y `frontend-purchases` en el perfil `frontend` |
| Vite | Puertos fijos `5174` y `5175` con `strictPort`; proxy desde `5173` |
| CI ([Jenkins](../infrastructure/jenkins-github.md)) | Formato, lint, tipos, Vitest, Playwright e imagen por app |
| `CORS_ORIGINS` del Gateway | Sin cambio: todo es mismo origen |

## Qué conserva la consola

La consola mantiene Panel y Administración. Mientras las apps nuevas no tengan
paridad, también conserva Inventario y Compras usando los mismos paquetes de
dominio. Después hay dos opciones (decisión abierta 2):

- **Enlazar.** La barra lateral de la consola abre las apps nuevas y la consola
  deja de incluir esos módulos.
- **Duplicar a propósito.** La consola conserva vistas completas para `ADMIN`.

## Fases

| Fase | Entrega | Criterio de salida |
| --- | --- | --- |
| 0 | Workspaces y paquetes `core`, `inventory` y `purchases`; la consola los consume | Las suites de la consola pasan sin cambios visibles |
| 1 | Endpoints P1 ([E1](new-endpoints.md#e1-get-apipurchasesproducts) y [E3](new-endpoints.md#e3-get-apiinventoryproductsidstock-adjustments)) | Pruebas de servicio y contratos documentados |
| 2 | Mismo origen: Nginx, proxy de Vite, exclusión en el worker de la consola, `BroadcastChannel` | E2E con dos apps abiertas a la vez, sin revocación |
| 3 | App de Compras | [Criterios de Compras](purchases-app/README.md#criterios-de-aceptación) |
| 4 | App de Inventario | [Criterios de Inventario](inventory-app/README.md#criterios-de-aceptación) |
| 5 | La consola enlaza a las apps; documentación final | `frontend-web.md` y este plan actualizados |

Compras va primero porque hoy tiene la carencia más visible: un agente sin
asignación de Inventario no puede buscar productos y escribe el UUID a mano.
E1 también corrige eso en la consola desde la fase 1.

## Riesgos y cómo probarlos

| Riesgo | Prueba |
| --- | --- |
| Revocación por refresh simultáneo entre apps | Playwright con dos páginas del mismo contexto (consola y una app) que renuevan a la vez; Auth recibe un refresh por rotación y la sesión sigue viva |
| Worker de la consola interceptando otras apps | Con la consola instalada y sin red, navegar a `/inventario/` no muestra la página offline de la consola |
| Logout que no se propaga | Cerrar sesión en una app deja a la otra en su login sin esperar al siguiente refresh |
| React duplicado | `npm ls react` en `apps/frontend` muestra una sola versión |
| Rol que cambia con la app abierta | Un 403 por rol cambiado lleva al login, igual que en la consola |

## Fuera de alcance

- **Apps nativas.** No pueden usar cookies `HttpOnly`; el
  [estándar de sesiones](../standards/jwt-and-sessions.md) pide un mecanismo de
  renovación propio para esos clientes, que sería trabajo nuevo en Auth y en el
  Gateway. Las PWA cubren la instalación en teléfono y escritorio.
- **Microfrontends** (module federation o similares). Tres apps independientes
  con paquetes compartidos resuelven lo mismo con menos piezas.
- **Proveedores, recepción y movimientos automáticos de stock.** Siguen fuera
  del modelo MVP ([modelo de datos](../architecture/data-model.md#fuera-del-modelo-mvp)).

## Decisiones abiertas

1. **Rutas públicas.** Este plan propone `/inventario/` y `/compras/`.
2. **Módulos de dominio en la consola** al terminar la fase 4: enlazar o
   duplicar.
3. **Login.** Propio por app (propuesto) o uno central en la consola con
   `?next=`.
4. **Orden.** Compras primero (propuesto) o Inventario primero.
5. **Endpoints P2 y P3.** Cuáles entran en la primera versión de cada app.
