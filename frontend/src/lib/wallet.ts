import {
  Networks,
  StellarWalletsKit,
} from "@creit.tech/stellar-wallets-kit";
import { FreighterModule } from "@creit.tech/stellar-wallets-kit/modules/freighter";
import { LobstrModule } from "@creit.tech/stellar-wallets-kit/modules/lobstr";
import { xBullModule } from "@creit.tech/stellar-wallets-kit/modules/xbull";
import { AlbedoModule } from "@creit.tech/stellar-wallets-kit/modules/albedo";
import { RabetModule } from "@creit.tech/stellar-wallets-kit/modules/rabet";
import { NETWORK_PASSPHRASE } from "../config";

/**
 * Conjunto de wallets que ofrecemos: Freighter, xBull, Albedo,
 * Lobstr y Rabet. Todas hablan SEP-43 y funcionan en navegador.
 */
function buildModules() {
  return [
    new FreighterModule(),
    new xBullModule(),
    new AlbedoModule(),
    new LobstrModule(),
    new RabetModule(),
  ];
}

let initialized = false;

/** Inicializa la wallet kit una sola vez. Idempotente. */
export function initWallet(): void {
  if (initialized) return;
  StellarWalletsKit.init({
    modules: buildModules(),
    network: Networks.TESTNET,
    authModal: { showInstallLabel: true, hideUnsupportedWallets: false },
  });
  initialized = true;
}

/**
 * Dirección que la kit recuerda de una sesión anterior, o null si
 * nunca se conectó una wallet en este navegador.
 */
export async function storedAddress(): Promise<string | null> {
  try {
    const { address } = await StellarWalletsKit.getAddress();
    return address && address.length > 0 ? address : null;
  } catch {
    return null;
  }
}

/** Abre el selector de wallets y devuelve la dirección conectada. */
export async function connectWallet(): Promise<string> {
  const { address } = await StellarWalletsKit.authModal();
  return address;
}

export async function disconnectWallet(): Promise<void> {
  await StellarWalletsKit.disconnect();
}

/** Pide a la wallet la firma de una transacción y devuelve el XDR firmado. */
export async function signWithWallet(
  xdr: string,
  address: string,
): Promise<string> {
  const { signedTxXdr } = await StellarWalletsKit.signTransaction(xdr, {
    networkPassphrase: NETWORK_PASSPHRASE,
    address,
  });
  return signedTxXdr;
}
