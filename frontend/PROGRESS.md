# Progreso del frontend de Volcán

Frontend del juego Volcán sobre el contrato Soroban de Stellar Testnet.
Todo lo de esta carpeta es el frontend; el contrato y `packages/` quedaron
intactos (solo se ejecutó `npm install && npm run build` dentro de
`packages/volcan`, requisito para consumir el paquete `volcan` como
dependencia local).

## Hecho

- [x] Proyecto Vite + React + TypeScript en `frontend/`, con la dependencia
  `"volcan": "file:../packages/volcan"` y `@creit.tech/stellar-wallets-kit`.
- [x] Wallets: Freighter, xBull, Albedo, Lobstr y Rabet en red
  Testnet. Botón conectar / desconectar, dirección abreviada en la barra y
  restauración de sesión anterior desde localStorage.
- [x] Botón "Fondear con Friendbot" cuando la cuenta conectada no existe en
  testnet (fondeo por fetch con enlace directo de respaldo).
- [x] Lecturas del contrato por simulación sin firmar: `volcanoes`,
  `get_record`, `games`, `get_run`, `get_stats`, `next_chance` y ledger
  actual del RPC, con sondeo cada 30 s.
- [x] Tarjetas de los 5 volcanes con nombre, probabilidad real
  (`next_chance`, base si no hay wallet conectada), puntos, elevación real y
  provincia. Click en la tarjeta = subir.
- [x] Panel de expedición: puntos en juego, subidas, vencimiento estimado
  (expires_ledger menos ledger actual, 5 s por ledger, con cuenta regresiva
  y hora local aproximada) y botón grande "Bajar y guardar X pts".
- [x] Resultado de cada subida: tirada contra probabilidad con pista
  animada de 0 a 99, cima o erupción, puntos sumados o perdidos, y enlace a
  la transacción en stellar.expert.
- [x] Panel de estadísticas del jugador (total, mejor expedición, subidas,
  erupciones, cobros), récord global y total de subidas del contrato.
- [x] Botón `keep_alive` (extiende 30 días el TTL de las estadísticas).
- [x] Estados de acción: preparando, firmando, enviando; errores legibles
  (wallet rechazada, cuenta sin fondos, red caída, etc.) con detalle
  técnico plegable.
- [x] Manejo de entradas de storage expiradas: si la simulación pide
  restauración, se envía primero la transacción de restore y luego la
  original (la wallet pide dos firmas).
- [x] Explicación corta de reglas y pie con enlaces al contrato y al RPC.
- [x] Español en toda la interfaz, responsive de 320 px a 1600 px sin scroll
  horizontal, tema tierra oscura / lava / verde selva, Fraunces (con ejes
  SOFT y WONK), Instrument Sans y Space Mono desde Google Fonts.
- [x] Reglas de diseño respetadas: hover solo cambia color, fondo, borde o
  opacidad; sin etiquetas en mayúsculas sobre títulos; sin bordes de
  acento en un solo lado; sin rayas ni guiones largos en los textos;
  navbar y contenido comparten el mismo contenedor.
- [x] `src/config.ts` lee `VITE_CONTRACT_ID` con fallback al contract ID de
  testnet del brief.
- [x] `npm run build` compila sin errores (`tsc -b && vite build`).

## Pendiente

- [ ] Prueba visual en navegador de verdad: levantar `npm run dev` y
  revisar la maquetación en 320 px y en 1440 px (no hubo navegador
  disponible durante el desarrollo; el chequeo de layout fue por código).
- [ ] Prueba end to end de una subida firmada con Freighter o Albedo
  (requiere wallet instalada y cuenta fondeada; la lógica de firma sigue el
  patrón `signAndSend` del cliente generado con `signTransaction` de la
  wallet kit).
- [ ] Code splitting opcional: el bundle sale en ~806 kB porque incluye
  dos copias del SDK de Stellar (16.x para `volcan` y 17.x para la wallet
  kit). No rompe nada; si molesta, se puede dividir con import dinámico.

## Cómo verificar

1. Prerrequisito: `npm install && npm run build` dentro de
   `packages/volcan` (ya ejecutado; genera `packages/volcan/dist`).
2. Compilación del frontend:
   `cd frontend && npm install && npm run build`. Debe terminar sin errores.
3. Lecturas del contrato contra testnet sin wallet:
   `cd frontend && node scripts/verify-contract-reads.mjs`. Verifica los
   cinco volcanes (Arenal 85 % / 1 pt, Poás 70 % / 2, Irazú 55 % / 3,
   Rincón de la Vieja 40 % / 5, Turrialba 25 % / 10), el récord, el total
   de subidas, el ledger actual, `get_run` y `get_stats` vacíos para una
   cuenta nueva, `next_chance` en probabilidades base y que `getAccount`
   falla para cuentas inexistentes (lo que activa el botón de Friendbot).
   Resultado de la última corrida: todas las lecturas OK.
4. Juego completo: `npm run dev`, conectar wallet en Testnet, fondear con
   Friendbot si hace falta, subir un volcán, ver la pista de tirada y
   bajar con "Bajar y guardar X pts". Cada resultado muestra el enlace
   `https://stellar.expert/explorer/testnet/tx/<hash>`.
5. Contract ID configurable: crear `.env.local` con
   `VITE_CONTRACT_ID=<otro id>` y recargar; el fallback es el ID del brief.
