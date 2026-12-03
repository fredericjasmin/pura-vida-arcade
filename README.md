# Volcán: Pura Vida Arcade

Minijuego en Stellar Testnet: subí volcanes de Costa Rica, juntá puntos y bajá antes de que hagan erupción.

- **Jugar:** https://pura-vida-arcade.vercel.app
- **Contrato en Testnet:** `CAONCW2MYU5JAL36KSCXKP2I74Q6I3VAKZHNQIS4PV4TUB2E3WAHTR6G`
  ([ver en Stellar Lab](https://lab.stellar.org/r/testnet/contract/CAONCW2MYU5JAL36KSCXKP2I74Q6I3VAKZHNQIS4PV4TUB2E3WAHTR6G))

Proyecto de la tarea 1 del Campamento 03 del Pura Vida Bootcamp.

## Cómo se juega

1. Conectá tu wallet (Freighter, xBull, Albedo...) en Testnet. Si tu cuenta no existe, fondeala con Friendbot desde la página.
2. Elegí un volcán y subilo. Cada uno tiene su probabilidad de llegar a la cima y su premio:

   | Volcán | Probabilidad base | Puntos |
   |---|---|---|
   | Arenal | 85 % | 1 |
   | Poás | 70 % | 2 |
   | Irazú | 55 % | 3 |
   | Rincón de la Vieja | 40 % | 5 |
   | Turrialba | 25 % | 10 |

3. El contrato tira un número del 0 al 99. Si sale menor que la probabilidad, llegás a la cima y sumás los puntos a tu expedición. Si no, el volcán hace erupción y perdés los puntos de esa expedición.
4. Cada subida exitosa calienta la montaña: la probabilidad de todos los volcanes baja 4 puntos en esa expedición (nunca menos de 5 %).
5. Cuando quieras, **bajá y guardá** los puntos: pasan a tu total. La expedición cobrada más alta de todos es el récord global.

La decisión es tuya: ¿una subida más al Turrialba o bajar con lo que tenés?

Todas las reglas viven en el contrato (`contracts/volcan/src/lib.rs`): la tirada (`env.prng()`), la probabilidad con calor, la erupción, el cobro y el récord. El frontend solo muestra el estado y firma las transacciones.

## Cómo usé el TTL y por qué

Cada dato se guarda en el tipo de almacenamiento que corresponde a cuánto tiene que vivir:

| Dato | Almacenamiento | TTL | Por qué |
|---|---|---|---|
| Expedición en curso (`Run`) | `temporary` | 1 día (17 280 ledgers), se renueva en cada subida exitosa | Es un dato de corto plazo. Si abandonás la expedición más de 24 h, la lava se enfría y se pierde: es parte de las reglas. No tiene sentido pagar renta persistente por algo que se descarta. Cuando hay erupción o cobrás, se borra en el momento (`remove`) en vez de esperar a que expire. |
| Estadísticas del jugador (`Stats`) | `persistent` | Se extiende a 30 días cada vez que jugás, solo si quedan menos de 15 | Es tu historial: tiene que durar. Con el umbral de 15 días no se paga una extensión en cada llamada, solo cuando hace falta. |
| Récord global y total de subidas | `instance` | Igual que stats: 30 días con umbral de 15, en cada `climb`, `cash_out` y `keep_alive` | Son datos de todo el contrato y comparten vida con su código. |

Además hay una función `keep_alive(player)` para extender tus estadísticas 30 días sin jugar. Y si un dato persistente llegara a archivarse, se puede restaurar con `stellar contract restore`.

Los tests (`contracts/volcan/src/test.rs`) verifican que la expedición queda con TTL de 1 día, que desaparece al pasar más de un día sin subir y que las estadísticas se extienden a 30 días.

## Estructura

```
contracts/volcan   Contrato Soroban (Rust) y tests
packages/volcan    Bindings TypeScript generados con stellar contract bindings
frontend           App React + Vite + Stellar Wallets Kit
scripts/deploy.sh  Compila, despliega en Testnet y regenera bindings
```

## Correr en local

Requisitos: Rust con el target `wasm32v1-none`, Stellar CLI y Node 20 o más.

```bash
# Tests del contrato
cargo test

# Desplegar tu propia copia en Testnet (opcional)
./scripts/deploy.sh

# Frontend
cd packages/volcan && npm install && npm run build && cd ../..
cd frontend && npm install && npm run dev
```

## Funciones del contrato

| Función | Firma | Qué hace |
|---|---|---|
| `climb(player, volcano_id)` | sí | Sube un volcán; empieza una expedición si no hay |
| `cash_out(player)` | sí | Guarda los puntos de la expedición |
| `keep_alive(player)` | no | Extiende el TTL de tus estadísticas |
| `volcanoes()` | no | Lista de volcanes |
| `get_run(player)` | no | Expedición en curso y en qué ledger vence |
| `next_chance(player, volcano_id)` | no | Probabilidad real de tu próxima subida |
| `get_stats(player)` | no | Tu historial |
| `get_record()` | no | Récord global |
| `games()` | no | Total de subidas jugadas |

## Limitaciones conocidas

El azar viene de `env.prng()` de Soroban, que sirve para un juego sin dinero en Testnet pero no es seguro para apuestas reales: un contrato intermedio podría llamar a `climb` y revertir la transacción si sale erupción. Para un juego con premios reales haría falta commit-reveal o un oráculo de aleatoriedad.
