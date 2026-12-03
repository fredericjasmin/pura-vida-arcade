interface GlyphProps {
  id: number;
  className?: string;
}

interface GlyphSpec {
  /** Silueta de la montaña. */
  ridge: string;
  /** Punto del cráter, en coordenadas del viewBox 0 0 64 44. */
  crater: { x: number; y: number; rx: number; ry: number };
  /** Camino de lava desde el cráter hacia la base. */
  lava: string;
  /** Curva de humo sobre el cráter. */
  smoke: string;
}

/**
 * Cinco siluetas distintas, una por volcán del contrato, dibujadas a mano.
 * La montaña es oscura; el fuego lleva el color propio de cada volcán.
 */
const GLYPHS: Record<number, GlyphSpec> = {
  // Arenal: cono truncado clásico.
  0: {
    ridge: "M2 44 L22 16 L27 12 L37 12 L42 16 L62 44 Z",
    crater: { x: 32, y: 12, rx: 5.5, ry: 2.2 },
    lava: "M32 14 L28.5 26 L32.5 23 L29 44",
    smoke: "M32 10.5 C35 7.5 37 8.5 39.5 5.5",
  },
  // Poás: domo ancho con caldera profunda.
  1: {
    ridge: "M2 44 L17 20 L26 13 L29 18 L35 18 L38 13 L47 20 L62 44 Z",
    crater: { x: 32, y: 15, rx: 7, ry: 2.6 },
    lava: "M32 17 L37 30 L33.5 28 L38 44",
    smoke: "M32 13 C29 10 27 11 24.5 8",
  },
  // Irazú: picos gemelos.
  2: {
    ridge: "M2 44 L14 24 L24 6 L32 20 L40 6 L50 24 L62 44 Z",
    crater: { x: 24, y: 6.5, rx: 4, ry: 1.8 },
    lava: "M24 8 L28 22 L24.5 20 L28.5 36 L24 44",
    smoke: "M24 5 C21 2.5 19.5 3.5 17 1.5",
  },
  // Rincón de la Vieja: cordillera rota con varios respiraderos.
  3: {
    ridge: "M2 44 L11 27 L19 30 L28 12 L36 23 L45 9 L57 28 L62 44 Z",
    crater: { x: 45, y: 9.5, rx: 4.2, ry: 1.9 },
    lava: "M45 11 L41.5 24 L45.5 21 L41 44",
    smoke: "M45 8 C48 5 50 6 52.5 3.5",
  },
  // Turrialba: pico alto y afilado.
  4: {
    ridge: "M4 44 L23 21 L32 2 L41 21 L60 44 Z",
    crater: { x: 32, y: 2.6, rx: 3.6, ry: 1.6 },
    lava: "M32 4.5 L36 20 L32.5 17 L37 34 L33 44",
    smoke: "M32 2 C35.5 1 38 -0.5 41 0.5",
  },
};

const FALLBACK_GLYPH: GlyphSpec = GLYPHS[4];

export function VolcanoGlyph({ id, className }: GlyphProps) {
  const spec = GLYPHS[id] ?? FALLBACK_GLYPH;
  return (
    <svg
      viewBox="0 0 64 44"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d={spec.ridge} fill="var(--glyph-rock)" stroke="var(--glyph-line)" strokeWidth="1" />
      <ellipse
        cx={spec.crater.x}
        cy={spec.crater.y}
        rx={spec.crater.rx}
        ry={spec.crater.ry}
        fill="var(--glyph-fire)"
      />
      <path
        d={spec.lava}
        fill="none"
        stroke="var(--glyph-fire)"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.85"
      />
      <path
        d={spec.smoke}
        fill="none"
        stroke="var(--glyph-smoke)"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.6"
      />
    </svg>
  );
}

/** Marca del juego, también usada como favicon. */
export function VolcanoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M10 48 L26 22 L32 32 L38 14 L54 48 Z" fill="#3b2413" stroke="#57381f" strokeWidth="1.5" strokeLinejoin="round" />
      <ellipse cx="38" cy="14.5" rx="5" ry="2.4" fill="#ff5a2f" />
      <ellipse cx="38" cy="14" rx="3" ry="1.4" fill="#ffb454" />
      <path
        d="M38 17 L34.5 30 L39 27 L36.5 40 L43 33 L40 48"
        fill="none"
        stroke="#ff5a2f"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M38 13 C41 10 43 11 45 8"
        fill="none"
        stroke="#bfa98b"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}
