# TechDistribution Purchases App

Frontend independiente para agentes y administradores del sistema de Compras.
Se publica bajo `/compras/`, usa el puerto `5175` en desarrollo y mantiene sus
propias dependencias, pruebas, PWA e imagen Docker.

La sesión usa access tokens exclusivamente en memoria. El refresh permanece en
la cookie `HttpOnly` de Auth, se serializa con el Web Lock
`techdistribution-auth-refresh` y el logout se propaga mediante el canal
`techdistribution-session`.

```powershell
npm install
npm run dev
```

Cuando se ejecuta junto con `admin-console`, se abre desde
`http://localhost:5173/compras/`; la consola reenvía esa subruta al servidor de
Vite de este proyecto para conservar un solo origen.

Validación local:

```powershell
npm run format:check
npm run lint
npm run typecheck
npm test
npm run test:e2e
```
