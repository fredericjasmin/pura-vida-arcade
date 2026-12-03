import type { Phase, Run } from "../lib/contract";
import { formatPoints } from "../lib/format";

interface RunPanelProps {
  address: string | null;
  run: Run | undefined;
  /** Segundos restantes estimados para el vencimiento. */
  remainingSeconds: number | null;
  /** Hora local estimada de vencimiento, ya formateada. */
  expiryClock: string | null;
  /** Palabra de día: "hoy" o "mañana". */
  expiryDay: string | null;
  actionKind: "climb" | "cashOut" | "keepAlive" | null;
  phase: Phase;
  disabled: boolean;
  onCashOut: () => void;
  onConnect: () => void;
}

export function RunPanel({
  address,
  run,
  remainingSeconds,
  expiryClock,
  expiryDay,
  actionKind,
  phase,
  disabled,
  onCashOut,
  onConnect,
}: RunPanelProps) {
  const cashingOut = actionKind === "cashOut";
  const busy = actionKind !== null;

  return (
    <aside className="panel run-panel" aria-labelledby="run-title">
      <h2 id="run-title" className="panel-title">
        Tu expedición
      </h2>

      {!address ? (
        <div className="run-empty">
          <p>
            Conecta tu wallet para empezar a subir. Tus puntos viven en el
            contrato, no en esta página.
          </p>
          <button type="button" className="btn btn-lava" onClick={onConnect}>
            Conectar wallet
          </button>
        </div>
      ) : !run ? (
        <div className="run-empty">
          <p>
            No tienes expedición en curso. Elige un volcán y sube: la
            expedición empieza sola con la primera subida.
          </p>
          <p className="run-empty-detail">
            Si dejas pasar unas 24 horas desde tu última subida, la expedición
            vence y sus puntos se pierden.
          </p>
        </div>
      ) : (
        <>
          <div className="run-points">
            <span className="run-points-value">{formatPoints(run.points)}</span>
            <span className="run-points-label">en juego ahora</span>
          </div>
          <dl className="run-facts">
            <div className="run-fact">
              <dt>Subidas</dt>
              <dd>{run.climbs}</dd>
            </div>
            <div className="run-fact">
              <dt>Vence</dt>
              <dd>
                {remainingSeconds === null || remainingSeconds <= 0
                  ? "por poco tiempo"
                  : formatCountdown(remainingSeconds)}
              </dd>
            </div>
          </dl>
          <p className="run-expiry">
            {expiryClock && remainingSeconds !== null && remainingSeconds > 0
              ? `Expira ${expiryDay ?? ""} alrededor de las ${expiryClock}, hora local.`
              : "Vence de un momento a otro: si la expedición expira, los puntos se pierden."}
          </p>
          <button
            type="button"
            className="btn btn-cashout"
            onClick={onCashOut}
            disabled={disabled || busy}
          >
            {cashingOut ? (
              <>
                <span className="spinner spinner-ink" aria-hidden="true" />
                {phaseText(phase)}
              </>
            ) : run.points > 0 ? (
              `Bajar y guardar ${formatPoints(run.points)}`
            ) : (
              "Bajar de la montaña"
            )}
          </button>
          <p className="run-hint">
            Al bajar, los puntos de la expedición pasan a tu total guardado.
            Si sigues subiendo, cada cima reduce 4 puntos la probabilidad de
            todos los volcanes.
          </p>
        </>
      )}
    </aside>
  );
}

function formatCountdown(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `en ~${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (rest === 0) return `en ~${hours} h`;
  return `en ~${hours} h ${rest} min`;
}

function phaseText(phase: Phase): string {
  if (phase === "preparando") return "Preparando el descenso…";
  if (phase === "firmando") return "Firma en tu wallet…";
  return "Enviando a la red…";
}
