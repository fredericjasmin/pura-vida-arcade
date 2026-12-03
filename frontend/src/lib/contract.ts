import { Client, rpc } from "volcan";
import type {
  Climb,
  Record as ContractRecord,
  Run,
  Stats,
  Volcano,
} from "volcan";
import {
  CONTRACT_ID,
  FRIEND_BOT_URL,
  NETWORK_PASSPHRASE,
  RPC_URL,
} from "../config";
import { signWithWallet } from "./wallet";

export type { Climb, ContractRecord, Run, Stats, Volcano };

/** Fases de una acción firmada, en orden. */
export type Phase = "preparando" | "firmando" | "enviando";
export type PhaseListener = (phase: Phase) => void;

export interface LedgerInfo {
  sequence: number;
  fetchedAt: number;
}

export interface ClimbOutcome {
  climb: Climb;
  hash?: string;
}

export interface CashOutOutcome {
  stats: Stats;
  hash?: string;
}

export interface KeepAliveOutcome {
  hash?: string;
}

let readClient: Client | null = null;

/**
 * Cliente de solo lectura. Al no pasar publicKey el SDK simula con una
 * cuenta vacía, así que no hace falta wallet ni saldo para leer.
 */
function reader(): Client {
  if (!readClient) {
    readClient = new Client({
      contractId: CONTRACT_ID,
      networkPassphrase: NETWORK_PASSPHRASE,
      rpcUrl: RPC_URL,
    });
  }
  return readClient;
}

let rpcServer: rpc.Server | null = null;

function server(): rpc.Server {
  if (!rpcServer) {
    rpcServer = new rpc.Server(RPC_URL, { allowHttp: false });
  }
  return rpcServer;
}

/**
 * Cliente que firma con la wallet del jugador. Cada acción construye el
 * suyo, con un oyente de fase pegado al flujo de firma.
 */
function writer(address: string, onPhase: PhaseListener): Client {
  return new Client({
    contractId: CONTRACT_ID,
    networkPassphrase: NETWORK_PASSPHRASE,
    rpcUrl: RPC_URL,
    publicKey: address,
    signTransaction: async (xdr: string, opts?: { address?: string }) => {
      onPhase("firmando");
      const signedTxXdr = await signWithWallet(xdr, opts?.address ?? address);
      onPhase("enviando");
      return { signedTxXdr };
    },
  });
}

interface SentTx {
  result: unknown;
  sendTransactionResponse?: { hash?: string };
  getTransactionResponse?: { hash?: string };
}

/**
 * Vista mínima de un AssembledTransaction para firmar y enviar. Usamos un
 * cast porque el SDK no reexporta todos los tipos que necesitamos, pero las
 * propiedades que tocamos aquí son parte de su API pública.
 */
interface SendableView {
  simulation?: { restorePreamble?: unknown };
  restoreFootprint: (preamble: unknown) => Promise<unknown>;
  signAndSend: () => Promise<SentTx>;
}

function asSendable(call: unknown): SendableView {
  return call as SendableView;
}

function hashOf(sent: SentTx): string | undefined {
  return (
    sent.sendTransactionResponse?.hash ?? sent.getTransactionResponse?.hash
  );
}

/**
 * Envía una transacción firmada. Si la simulación indica que alguna entrada
 * de storage del jugador expiró, primero envía la transacción de restauración
 * (la wallet pedirá dos firmas) y luego reconstruye la original.
 */
async function signedSend(
  build: () => Promise<unknown>,
): Promise<{ result: unknown; hash?: string }> {
  let assembled = asSendable(await build());
  const preamble = assembled.simulation?.restorePreamble;
  if (preamble) {
    await assembled.restoreFootprint(preamble);
    assembled = asSendable(await build());
  }
  const sent = await assembled.signAndSend();
  return { result: sent.result, hash: hashOf(sent) };
}

// ---------------------------------------------------------------- lecturas

export async function loadVolcanoes(): Promise<Volcano[]> {
  const call = await reader().volcanoes();
  return call.result;
}

export async function loadRecord(): Promise<ContractRecord | undefined> {
  const call = await reader().get_record();
  return call.result;
}

export async function loadGames(): Promise<number> {
  const call = await reader().games();
  return call.result;
}

export async function loadLatestLedger(): Promise<LedgerInfo> {
  const response = await server().getLatestLedger();
  return { sequence: Number(response.sequence), fetchedAt: Date.now() };
}

/** Expedición en curso del jugador, si vive. */
export async function loadRun(address: string): Promise<Run | undefined> {
  const call = await reader().get_run({ player: address });
  return call.result;
}

export async function loadStats(address: string): Promise<Stats> {
  const call = await reader().get_stats({ player: address });
  return call.result;
}

/** Probabilidad real de la próxima subida a un volcán. */
export async function loadNextChance(
  address: string,
  volcanoId: number,
): Promise<number> {
  const call = await reader().next_chance({
    player: address,
    volcano_id: volcanoId,
  });
  return call.result;
}

export async function loadChances(
  address: string,
  volcanoes: Volcano[],
): Promise<Record<number, number>> {
  const entries = await Promise.all(
    volcanoes.map(async (volcano) => {
      const chance = await loadNextChance(address, volcano.id);
      return [volcano.id, chance] as const;
    }),
  );
  return Object.fromEntries(entries);
}

/** ¿Existe la cuenta en testnet? (si no, hay que fondearla con Friendbot) */
export async function accountExists(address: string): Promise<boolean> {
  try {
    await server().getAccount(address);
    return true;
  } catch {
    return false;
  }
}

export function friendbotLink(address: string): string {
  return `${FRIEND_BOT_URL}?addr=${encodeURIComponent(address)}`;
}

/** Fondea una cuenta de testnet con Friendbot. */
export async function fundWithFriendbot(address: string): Promise<void> {
  const response = await fetch(friendbotLink(address));
  if (!response.ok) {
    throw new Error(`Friendbot respondió con estado ${response.status}`);
  }
}

// ---------------------------------------------------------------- acciones

/** Sube un volcán con la wallet conectada. */
export async function climbVolcano(
  address: string,
  volcanoId: number,
  onPhase: PhaseListener,
): Promise<ClimbOutcome> {
  const client = writer(address, onPhase);
  const { result, hash } = await signedSend(() =>
    client.climb({ player: address, volcano_id: volcanoId }),
  );
  return { climb: result as Climb, hash };
}

/** Baja y guarda los puntos de la expedición. */
export async function cashOut(
  address: string,
  onPhase: PhaseListener,
): Promise<CashOutOutcome> {
  const client = writer(address, onPhase);
  const { result, hash } = await signedSend(() =>
    client.cash_out({ player: address }),
  );
  return { stats: result as Stats, hash };
}

/** Extiende 30 días el TTL de las estadísticas persistentes del jugador. */
export async function keepAlive(
  address: string,
  onPhase: PhaseListener,
): Promise<KeepAliveOutcome> {
  const client = writer(address, onPhase);
  const { hash } = await signedSend(() =>
    client.keep_alive({ player: address }),
  );
  return { hash };
}
