import type { FriendlyError } from "../lib/errors";

export function ErrorBanner({
  error,
  onDismiss,
}: {
  error: FriendlyError;
  onDismiss: () => void;
}) {
  return (
    <div className="banner banner-error" role="alert">
      <div className="banner-body">
        <p className="banner-title">{error.title}</p>
        {error.detail ? (
          <details className="banner-detail">
            <summary>Detalle técnico</summary>
            <pre>{error.detail}</pre>
          </details>
        ) : null}
      </div>
      <button
        type="button"
        className="banner-close"
        onClick={onDismiss}
        aria-label="Cerrar el aviso"
      >
        ×
      </button>
    </div>
  );
}

interface FriendbotBannerProps {
  address: string;
  funding: boolean;
  onFund: () => void;
  directLink: string;
}

export function FriendbotBanner({
  address,
  funding,
  onFund,
  directLink,
}: FriendbotBannerProps) {
  return (
    <div className="banner banner-fund" role="status">
      <div className="banner-body">
        <p className="banner-title">
          Tu cuenta todavía no existe en testnet.
        </p>
        <p className="banner-sub">
          Fúndala con Friendbot para recibir XLM de prueba y poder firmar tus
          subidas.
        </p>
        <div className="banner-actions">
          <button
            type="button"
            className="btn btn-lava btn-sm"
            onClick={onFund}
            disabled={funding}
          >
            {funding ? "Fondeando…" : "Fondear con Friendbot"}
          </button>
          <a
            className="link-quiet"
            href={directLink}
            target="_blank"
            rel="noopener noreferrer"
          >
            Abrir el enlace directo
          </a>
        </div>
        <p className="banner-code">{address}</p>
      </div>
    </div>
  );
}
