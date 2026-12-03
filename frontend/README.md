# Volcán (frontend)

Frontend del juego push your luck sobre los volcanes de Costa Rica, contra
el contrato Soroban en Stellar Testnet. El contrato vive en `contracts/` y
sus bindings TypeScript en `packages/volcan`.

## Puesta en marcha

```bash
# 1. Compilar los bindings del contrato (una sola vez por cambio del contrato)
cd packages/volcan && npm install && npm run build

# 2. Levantar el frontend
cd ../../frontend && npm install && npm run dev
```

Para producción: `npm run build` (genera `dist/`).

El ID del contrato se configura en `src/config.ts`; se puede sobrescribir
creando un `.env.local` con `VITE_CONTRACT_ID=<id>`.

## Estructura

- `src/lib/contract.ts`: lecturas simuladas y acciones firmadas contra el
  contrato (`climb`, `cash_out`, `keep_alive`), con restauración de TTL.
- `src/lib/wallet.ts`: integración con `@creit.tech/stellar-wallets-kit`
  (Freighter, xBull, Albedo, Rabet) en Testnet.
- `src/components/`: barra, héroes, tarjetas de volcanes, panel de
  expedición, resultado de tirada, estadísticas y reglas.
- `scripts/verify-contract-reads.mjs`: verificación de lecturas contra el
  RPC de testnet sin wallet.

Estado detallado de la tarea: `PROGRESS.md`.
