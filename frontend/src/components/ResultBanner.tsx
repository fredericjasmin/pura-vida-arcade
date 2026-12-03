import { useEffect, useState } from "react";
import type { Climb, Stats } from "../lib/contract";
import { explorerTxUrl } from "../config";
import { formatNumber, formatPoints } from "../lib/format";

export type ResultView =
  | {
      kind: "climb";
      volcanoName: string;
      climb: Climb;
      /** Puntos que tenía la expedición antes de esta subida. */
      previousPoints: number;
    }
  | { kind: "cashOut"; points: number; stats: Stats }
  | { kind: "keepAlive" };

interface ResultBannerProps {
  result: ResultView;
  txHash?: string;
}

export function ResultBanner({ result, txHash }: ResultBannerProps) {
  if (result.kind === "climb") {
    return <ClimbResult result={result} txHash={txHash} />;
  }
  if (result.kind === "cashOut") {
    return <CashOutResult result={result} txHash={txHash} />;
  }
  return (
    <div className="result result-keep" role="status">
      <div>
        <p className="result-title">Tus estadísticas quedan vivas 30 días más.</p>
        <p className="result-sub">
          El contrato extendió el tiempo de vida de tu historial sin que
          tengas que jugar hoy.
        </p>
      </div>
      {txHash ? <TxLink hash={txHash} /> : null}
    </div>
  );
}

function ClimbResult({
  result,
  txHash,
}: {
  result: Extract<ResultView, { kind: "climb" }>;
  txHash?: string;
}) {
  const { climb, volcanoName, previousPoints } = result;
  const success = climb.success;
  return (
    <div
      className={success ? "result result-cima" : "result result-erupcion"}
      role="status"
    >
      <div className="result-main">
        <p className="result-title">
          {success
            ? `¡Cima en el ${volcanoName}!`
            : `Erupción en el ${volcanoName}`}
        </p>
        <p className="result-sub">
          {success
            ? `La tirada salió ${climb.roll} contra una probabilidad de ${climb.chance} %. Sumaste ${formatPoints(
                climb.gained,
              )} y la expedición queda en ${formatPoints(climb.run_points)}.`
            : `La tirada salió ${climb.roll} contra una probabilidad de ${climb.chance} %. El volcán se tragó los ${formatPoints(
                previousPoints,
              )} que llevabas acumulados.`}
        </p>
        <RollTrack roll={climb.roll} chance={climb.chance} />
        {txHash ? <TxLink hash={txHash} /> : null}
      </div>
    </div>
  );
}

function CashOutResult({
  result,
  txHash,
}: {
  result: Extract<ResultView, { kind: "cashOut" }>;
  txHash?: string;
}) {
  return (
    <div className="result result-cash" role="status">
      <div>
        <p className="result-title">
          Bajaste y guardaste {formatPoints(result.points)}.
        </p>
        <p className="result-sub">
          Tu total guardado es {formatNumber(result.stats.total)} pts y tu
          mejor expedición cobrada quedó en {formatNumber(result.stats.best_run)}{" "}
          pts.
        </p>
      </div>
      {txHash ? <TxLink hash={txHash} /> : null}
    </div>
  );
}

export function TxLink({ hash }: { hash: string }) {
  return (
    <a
      className="tx-link"
      href={explorerTxUrl(hash)}
      target="_blank"
      rel="noopener noreferrer"
    >
      Ver la transacción en stellar.expert
    </a>
  );
}

/**
 * Pista de tirada: verde si cae debajo de la probabilidad, lava si la
 * supera. La aguja barre hasta la tirada con una animación sencilla.
 */
export function RollTrack({ roll, chance }: { roll: number; chance: number }) {
  const [needle, setNeedle] = useState<number | null>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setNeedle(roll);
      return;
    }
    setNeedle(0);
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => setNeedle(roll));
    });
    return () => cancelAnimationFrame(frame);
  }, [roll]);

  const pos = needle ?? 0;
  return (
    <figure
      className="roll"
      aria-label={`Tirada ${roll} contra probabilidad ${chance}`}
    >
      <div className="roll-scale">
        <div className="roll-zone roll-ok" style={{ width: `${chance}%` }} />
        <div
          className="roll-zone roll-bad"
          style={{ left: `${chance}%`, width: `${100 - chance}%` }}
        />
        <div className="roll-needle" style={{ left: `${pos}%` }} />
        <span
          className={
            roll < chance
              ? "roll-needle-value is-ok"
              : "roll-needle-value is-bad"
          }
          style={{ left: `${pos}%` }}
        >
          {roll}
        </span>
      </div>
      <figcaption className="roll-caption">
        <span>0</span>
        <span>la cima vive entre 0 y {Math.max(0, chance - 1)}</span>
        <span>99</span>
      </figcaption>
    </figure>
  );
}
