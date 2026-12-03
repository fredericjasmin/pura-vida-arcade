import type { ContractRecord, Stats } from "../lib/contract";
import type { Phase } from "../lib/contract";
import { explorerAddressUrl } from "../config";
import { formatNumber, shortAddress } from "../lib/format";

interface StatsPanelProps {
  address: string | null;
  stats: Stats | undefined;
  record: ContractRecord | undefined;
  games: number | undefined;
  actionKind: "climb" | "cashOut" | "keepAlive" | null;
  phase: Phase;
  keepAliveNote: string | null;
  onKeepAlive: () => void;
}

export function StatsPanel({
  address,
  stats,
  record,
  games,
  actionKind,
  phase,
  keepAliveNote,
  onKeepAlive,
}: StatsPanelProps) {
  const keepingAlive = actionKind === "keepAlive";
  const busy = actionKind !== null;

  return (
    <section className="stats-grid" aria-labelledby="stats-title">
      <h2 id="stats-title" className="section-title">
        Estadísticas
      </h2>

      <div className="panel stats-player">
        <h3 className="panel-title">Tus números</h3>
        {address && stats ? (
          <>
            <div className="stat-chips">
              <StatChip label="Puntos guardados" value={`${formatNumber(stats.total)}`} strong />
              <StatChip label="Mejor expedición" value={`${formatNumber(stats.best_run)} pts`} />
              <StatChip label="Subidas" value={formatNumber(stats.climbs)} />
              <StatChip label="Erupciones" value={formatNumber(stats.eruptions)} />
              <StatChip label="Cobros" value={formatNumber(stats.cash_outs)} />
            </div>
            <div className="keep-alive">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={onKeepAlive}
                disabled={busy}
              >
                {keepingAlive ? (
                  <>
                    <span className="spinner spinner-inline" aria-hidden="true" />
                    {phase === "preparando"
                      ? "Preparando…"
                      : phase === "firmando"
                        ? "Firma en tu wallet…"
                        : "Enviando…"}
                  </>
                ) : (
                  "Extender mis estadísticas 30 días"
                )}
              </button>
              <p className="keep-alive-note">
                {keepAliveNote ??
                  "Si vas a estar tiempo sin jugar, esto mantiene vivo tu historial en el ledger (keep_alive)."}
              </p>
            </div>
          </>
        ) : address ? (
          <p className="stats-empty">Cargando tus números…</p>
        ) : (
          <p className="stats-empty">
            Conecta tu wallet para ver tu historial: puntos guardados, mejor
            expedición y tus erupciones.
          </p>
        )}
      </div>

      <div className="panel stats-record">
        <h3 className="panel-title">Récord global</h3>
        {record ? (
          <>
            <p className="record-points">{formatNumber(record.points)} pts</p>
            <p className="record-holder">
              por{" "}
              <a
                href={explorerAddressUrl(record.player)}
                target="_blank"
                rel="noopener noreferrer"
              >
                {shortAddress(record.player)}
              </a>{" "}
              en el ledger {formatNumber(record.ledger)}
            </p>
          </>
        ) : (
          <p className="stats-empty">
            Nadie ha cobrado puntos todavía. El récord está abierto.
          </p>
        )}
      </div>

      <div className="panel stats-global">
        <h3 className="panel-title">El contrato</h3>
        {games === undefined ? (
          <p className="stats-empty">Cargando…</p>
        ) : (
          <>
            <p className="record-points">{formatNumber(games)}</p>
            <p className="record-holder">subidas jugadas en total</p>
          </>
        )}
      </div>
    </section>
  );
}

function StatChip({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className={strong ? "stat-chip stat-chip-strong" : "stat-chip"}>
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}
