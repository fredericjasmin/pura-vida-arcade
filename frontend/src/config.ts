const fallbackContractId =
  "CAONCW2MYU5JAL36KSCXKP2I74Q6I3VAKZHNQIS4PV4TUB2E3WAHTR6G";

const envContractId = import.meta.env.VITE_CONTRACT_ID as string | undefined;

/** Dirección del contrato volcan en Stellar Testnet. */
export const CONTRACT_ID: string =
  envContractId && envContractId.length > 0 ? envContractId : fallbackContractId;

export const RPC_URL = "https://soroban-testnet.stellar.org";

export const NETWORK_PASSPHRASE = "Test SDF Network ; September 2015";

export const FRIEND_BOT_URL = "https://friendbot.stellar.org";

export const EXPLORER_BASE = "https://stellar.expert/explorer/testnet";

export const explorerTxUrl = (hash: string): string =>
  `${EXPLORER_BASE}/tx/${hash}`;

export const explorerContractUrl = (): string =>
  `${EXPLORER_BASE}/contract/${CONTRACT_ID}`;

export const explorerAddressUrl = (address: string): string =>
  `${EXPLORER_BASE}/account/${address}`;

/** Segundos aproximados que tarda un ledger de Stellar en cerrar. */
export const SECONDS_PER_LEDGER = 5;

/** Ledgers que dura la expedición desde la última subida (aprox. 24 h). */
export const RUN_TTL_LEDGERS = 17280;
