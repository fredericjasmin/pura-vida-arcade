import type { CSSProperties } from "react";
import type { Phase, Volcano } from "../lib/contract";
import { formatChance, formatPoints } from "../lib/format";
import { volcanoMeta } from "../lib/volcanoMeta";
import { VolcanoGlyph } from "./glyphs";

export type CardStatus = "idle" | "climbing" | "busy" | "disabled";

interface VolcanoCardProps {
  volcano: Volcano;
  /** Probabilidad real de la próxima subida. */
  chance: number;
  /** Probabilidad base del contrato, para notar la decaída. */
  baseChance: number;
  status: CardStatus;
  phase: Phase;
  /** Si no hay wallet conectada, la tarjeta invita a conectar. */
  connectHint: boolean;
  onClimb: (volcanoId: number) => void;
}

const PHASE_TEXT: Record<Phase, string> = {
  preparando: "Preparando la subida…",
  firmando: "Firma en tu wallet…",
  enviando: "Enviando a la red…",
};

export function VolcanoCard({
  volcano,
  chance,
  baseChance,
  status,
  phase,
  connectHint,
  onClimb,
}: VolcanoCardProps) {
  const meta = volcanoMeta(volcano.id);
  const decayed = chance < baseChance;

  return (
    <button
      type="button"
      className={[
        "volcano-card",
        status === "climbing" ? "is-climbing" : "",
        status === "busy" || status === "disabled" ? "is-muted" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ "--volcano-color": meta.color } as CSSProperties}
      onClick={() => onClimb(volcano.id)}
      disabled={status === "disabled"}
      aria-busy={status === "climbing"}
    >
      <span className="volcano-visual">
        <VolcanoGlyph id={volcano.id} className="volcano-glyph" />
      </span>
      <span className="volcano-body">
        <span className="volcano-name">{volcano.name}</span>
        <span className="volcano-place">
          {meta.elevation}, {meta.place}
        </span>
        <span className="volcano-chance">
          <span className="chance-value">{formatChance(chance)}</span>
          <span className="chance-label">
            {decayed ? `base ${formatChance(baseChance)}` : "de cima"}
          </span>
        </span>
        <span className="volcano-points">{formatPoints(volcano.points)}</span>
      </span>
      <span className="volcano-cta">
        {status === "climbing" ? (
          <>
            <span className="spinner spinner-inline" aria-hidden="true" />
            {PHASE_TEXT[phase]}
          </>
        ) : connectHint ? (
          "Conectar wallet para subir"
        ) : status === "disabled" ? (
          "Cuenta sin fondos en testnet"
        ) : (
          "Subir este volcán"
        )}
      </span>
    </button>
  );
}
