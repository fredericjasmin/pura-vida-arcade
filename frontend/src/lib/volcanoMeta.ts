export interface VolcanoMeta {
  /** Elevación real del volcán, para dar sabor costarricense. */
  elevation: string;
  /** Provincia donde está. */
  place: string;
  /** Color de fuego propio: de verde montaña a lava. */
  color: string;
}

/**
 * Datos reales de los cinco volcanes del contrato, por id.
 * Los nombres y reglas del juego vienen del contrato; esto es solo
 * información geográfica y paleta.
 */
export const VOLCANO_META: Record<number, VolcanoMeta> = {
  0: { elevation: "1 633 m", place: "Alajuela", color: "#5aa26f" },
  1: { elevation: "2 708 m", place: "Alajuela", color: "#c9a13b" },
  2: { elevation: "3 432 m", place: "Cartago", color: "#d97a2b" },
  3: { elevation: "1 916 m", place: "Guanacaste", color: "#e0492b" },
  4: { elevation: "3 340 m", place: "Cartago", color: "#ff5a2f" },
};

const FALLBACK: VolcanoMeta = { elevation: "?", place: "Costa Rica", color: "#ffb454" };

export function volcanoMeta(id: number): VolcanoMeta {
  return VOLCANO_META[id] ?? FALLBACK;
}
