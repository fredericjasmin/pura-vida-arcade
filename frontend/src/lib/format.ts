import {
  SECONDS_PER_LEDGER,
} from "../config";

/** Recorta una dirección para mostrarla con legibilidad. */
export function shortAddress(address: string): string {
  if (address.length <= 10) return address;
  return `${address.slice(0, 5)}…${address.slice(-4)}`;
}

const numberFormatter = new Intl.NumberFormat("es-CR");

export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

/** "1 pt" o "12 pts", con separador de miles en español. */
export function formatPoints(value: number): string {
  if (value === 1) return "1 pt";
  return `${numberFormatter.format(value)} pts`;
}

/** "17 %" con el espacio fino que usamos en toda la interfaz. */
export function formatChance(value: number): string {
  return `${numberFormatter.format(value)} %`;
}

/** Convierte una cantidad de segundos en una frase aproximada. */
export function formatDuration(seconds: number): string {
  if (seconds < 60) return "menos de un minuto";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `~${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (rest === 0) return `~${hours} h`;
  return `~${hours} h ${rest} min`;
}

/** Hora local estimada a la que vence la expedición. */
export function formatClock(date: Date): string {
  return new Intl.DateTimeFormat("es-CR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatDay(date: Date): string {
  const today = new Date();
  const sameDay =
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear();
  if (sameDay) return "hoy";
  const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
  const isTomorrow =
    date.getDate() === tomorrow.getDate() &&
    date.getMonth() === tomorrow.getMonth() &&
    date.getFullYear() === tomorrow.getFullYear();
  if (isTomorrow) return "mañana";
  return new Intl.DateTimeFormat("es-CR", {
    day: "numeric",
    month: "short",
  }).format(date);
}

export interface ExpiryEstimate {
  /** Segundos restantes estimados, puede ser negativo si ya venció. */
  remainingSeconds: number;
  /** Ledger actual estimado según el tiempo transcurrido. */
  estimatedLedger: number;
}

/**
 * Estima cuántos ledgers quedan entre el momento de la consulta y el vencimiento,
 * avanzando el reloj en el tiempo transcurrido desde la última lectura del RPC.
 */
export function estimateLedger(
  currentLedger: number,
  ledgerFetchedAtMs: number,
  nowMs: number,
): number {
  const elapsedSeconds = Math.max(0, (nowMs - ledgerFetchedAtMs) / 1000);
  return currentLedger + elapsedSeconds / SECONDS_PER_LEDGER;
}

export function estimateExpiry(
  expiresLedger: number,
  currentLedger: number,
  ledgerFetchedAtMs: number,
  nowMs: number,
): ExpiryEstimate {
  const estimatedLedger = estimateLedger(currentLedger, ledgerFetchedAtMs, nowMs);
  const remainingLedgers = expiresLedger - estimatedLedger;
  return {
    remainingSeconds: remainingLedgers * SECONDS_PER_LEDGER,
    estimatedLedger,
  };
}
