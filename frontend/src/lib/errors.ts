export interface FriendlyError {
  /** Frase corta y entendible para mostrar al jugador. */
  title: string;
  /** Detalle técnico opcional para depurar. */
  detail?: string;
}

const rawText = (err: unknown): string => {
  if (err instanceof Error) return `${err.name}: ${err.message}`;
  if (typeof err === "string") return err;
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
};

/**
 * Traduce cualquier error de wallet, RPC o contrato a un mensaje legible.
 */
export function describeError(err: unknown): FriendlyError {
  const text = rawText(err);
  const lower = text.toLowerCase();

  if (lower.includes("userrejected") || /cancel|reject|denegad|rechaz/.test(lower)) {
    return {
      title: "Cancelaste la firma en tu wallet.",
      detail: text,
    };
  }
  if (lower.includes("nonactiverun")) {
    return {
      title: "No tienes expedición en curso.",
      detail: text,
    };
  }
  if (lower.includes("invalidvolcano")) {
    return {
      title: "Ese volcán no existe en el contrato.",
      detail: text,
    };
  }
  if (
    lower.includes("404") ||
    lower.includes("account not found") ||
    lower.includes("does not exist") ||
    lower.includes("resource_missing")
  ) {
    return {
      title:
        "Tu cuenta todavía no existe en testnet o el contrato no reconoce ese dato.",
      detail: text,
    };
  }
  if (
    lower.includes("insufficient") ||
    lower.includes("underfunded") ||
    lower.includes("no funds") ||
    lower.includes("not enough")
  ) {
    return {
      title:
        "Tu cuenta no tiene suficientes XLM para pagar la tarifa de la transacción.",
      detail: text,
    };
  }
  if (lower.includes("network passphrase")) {
    return {
      title:
        "Tu wallet está en otra red. Cambia la wallet a Stellar Testnet e intenta de nuevo.",
      detail: text,
    };
  }
  if (
    lower.includes("timed out") ||
    lower.includes("timeout") ||
    lower.includes("still pending")
  ) {
    return {
      title:
        "La transacción tardó demasiado en confirmarse. Revisa tu wallet antes de reintentar.",
      detail: text,
    };
  }
  if (
    lower.includes("failed to fetch") ||
    lower.includes("networkerror") ||
    lower.includes("network request") ||
    lower.includes("load failed")
  ) {
    return {
      title:
        "No pudimos comunicarnos con la red de testnet. Revisa tu conexión e intenta de nuevo.",
      detail: text,
    };
  }
  if (lower.includes("simulationfailed")) {
    return {
      title: "El contrato rechazó la operación en la simulación.",
      detail: text,
    };
  }
  if (lower.includes("not found")) {
    return {
      title: "No encontramos lo que buscabas en la red.",
      detail: text,
    };
  }
  return {
    title: "Algo falló al hablar con la wallet o con la red.",
    detail: text,
  };
}
