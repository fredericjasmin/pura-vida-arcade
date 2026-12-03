import { VolcanoMark } from "./glyphs";

interface NavbarProps {
  address: string | null;
  connecting: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
}

export function Navbar({
  address,
  connecting,
  onConnect,
  onDisconnect,
}: NavbarProps) {
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <div className="brand">
          <VolcanoMark className="brand-mark" />
          <span className="brand-name">
            Volcán
            <span className="brand-sub">Pura Vida Arcade</span>
          </span>
        </div>
        <div className="navbar-side">
          <span className="net-badge" title="La red donde corre el contrato">
            <span className="net-dot" aria-hidden="true" />
            <span className="hide-sm">Stellar </span>Testnet
          </span>
          {address ? (
            <>
              <span className="wallet-address" title={address}>
                {address.slice(0, 4)}…{address.slice(-4)}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={onDisconnect}
              >
                <span className="hide-sm">Desconectar</span>
                <span className="show-sm">Salir</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-lava btn-sm"
              onClick={onConnect}
              disabled={connecting}
            >
              {connecting ? "Abriendo wallet…" : "Conectar wallet"}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
