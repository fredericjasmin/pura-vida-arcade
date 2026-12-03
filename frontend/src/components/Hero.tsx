export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div
        className="hero-glow"
        aria-hidden="true"
      />
      <svg
        className="hero-ridge"
        viewBox="0 0 1200 240"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        focusable="false"
      >
        <path
          d="M0 240 L120 150 L260 190 L420 110 L560 160 L700 90 L860 170 L1000 130 L1120 180 L1200 150 L1200 240 Z"
          fill="#20150c"
        />
        <path
          d="M0 240 L150 190 L300 210 L480 150 L640 190 L780 140 L940 200 L1080 170 L1200 200 L1200 240 Z"
          fill="#170e07"
        />
        <path
          d="M0 240 L200 220 L420 205 L640 215 L860 200 L1060 218 L1200 210 L1200 240 Z"
          fill="#0f0805"
        />
      </svg>
      <div className="container hero-inner">
        <h1 id="hero-title" className="hero-title">
          Volcán
        </h1>
        <p className="hero-pitch">
          Un juego de empujar tu suerte en cinco volcanes de Costa Rica.
          Sube mientras la montaña lo permita, acumula puntos en tu expedición y
          baja a tiempo para guardarlos. Una erupción se traga todo lo que
          arriesgaste.
        </p>
        <p className="hero-note">
          Juego experimental sobre Soroban, en Stellar Testnet. Los puntos no
          tienen valor monetario.
        </p>
      </div>
    </section>
  );
}
