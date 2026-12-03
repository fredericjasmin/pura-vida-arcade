/**
 * Verificación manual de las lecturas del contrato Volcán contra el RPC de
 * Stellar Testnet. Usa las mismas opciones que src/lib/contract.ts.
 *
 * Uso: node scripts/verify-contract-reads.mjs
 */
import { Client, Keypair, rpc } from "volcan";

const CONTRACT_ID =
  "CAONCW2MYU5JAL36KSCXKP2I74Q6I3VAKZHNQIS4PV4TUB2E3WAHTR6G";
const RPC_URL = "https://soroban-testnet.stellar.org";
const NETWORK_PASSPHRASE = "Test SDF Network ; September 2015";

const results = [];
function check(name, condition, detail) {
  results.push({ name, ok: Boolean(condition), detail });
  const mark = condition ? "OK " : "FALLA";
  console.log(`[${mark}] ${name}${detail ? ` :: ${detail}` : ""}`);
}

const reader = new Client({
  contractId: CONTRACT_ID,
  networkPassphrase: NETWORK_PASSPHRASE,
  rpcUrl: RPC_URL,
});

const server = new rpc.Server(RPC_URL, { allowHttp: false });

// 1. volcanoes
const volcanoCall = await reader.volcanoes();
const volcanoes = volcanoCall.result;
check(
  "volcanoes() devuelve 5 volcanes",
  Array.isArray(volcanoes) && volcanoes.length === 5,
  volcanoes.map((v) => `${v.id}:${v.name} ${v.chance}% ${v.points}pts`).join(" | "),
);

// 2. record
const record = (await reader.get_record()).result;
console.log(
  record
    ? `[OK ] get_record() :: ${record.points} pts por ${record.player.slice(0, 8)}… en ledger ${record.ledger}`
    : "[OK ] get_record() :: nadie ha cobrado todavía",
);

// 3. games
const games = (await reader.games()).result;
check(
  "games() devuelve un número",
  typeof games === "number",
  `subidas totales: ${games}`,
);

// 4. ledger actual
const ledgerInfo = await server.getLatestLedger();
check(
  "getLatestLedger() responde",
  Number(ledgerInfo.sequence) > 0,
  `ledger ${ledgerInfo.sequence}`,
);

// 5. lecturas con dirección inexistente (sin wallet conectada)
const dummy = Keypair.random().publicKey();
const run = (await reader.get_run({ player: dummy })).result;
check(
  "get_run() de una cuenta nueva es vacío (null o undefined)",
  run === undefined || run === null,
  `typeof: ${typeof run}`,
);

const stats = (await reader.get_stats({ player: dummy })).result;
check(
  "get_stats() de una cuenta nueva es puro cero",
  stats && stats.total === 0 && stats.climbs === 0 && stats.eruptions === 0,
  JSON.stringify(stats),
);

const chances = await Promise.all(
  volcanoes.map(async (v) => [
    v.id,
    (await reader.next_chance({ player: dummy, volcano_id: v.id })).result,
  ]),
);
check(
  "next_chance() sin expedición devuelve la probabilidad base",
  chances.every(([id, chance]) => chance === volcanoes.find((v) => v.id === id).chance),
  chances.map(([id, chance]) => `${id}:${chance}%`).join(" "),
);

// 6. getAccount de una cuenta inexistente falla (lo que accountExists espera)
let missing = false;
try {
  await server.getAccount(dummy);
} catch (err) {
  missing = true;
  console.log(`[OK ] getAccount() de cuenta nueva falla :: ${String(err).slice(0, 90)}`);
}
check("getAccount() de una cuenta nueva lanza error", missing);

// 7. si hay récord, leer la expedición del récord-holder (cuenta real)
if (record) {
  const holderRun = (await reader.get_run({ player: record.player })).result;
  console.log(
    holderRun
      ? `[OK ] get_run() del récord-holder :: ${holderRun.points} pts, ${holderRun.climbs} subidas, vence en ledger ${holderRun.expires_ledger}`
      : "[OK ] get_run() del récord-holder :: sin expedición viva",
  );
}

const failures = results.filter((r) => !r.ok).length;
console.log(
  failures === 0
    ? "\nTodas las lecturas del contrato funcionan."
    : `\n${failures} lecturas fallaron.`,
);
process.exit(failures === 0 ? 0 : 1);
