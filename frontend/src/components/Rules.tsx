export function Rules() {
  return (
    <section className="rules" aria-labelledby="rules-title">
      <div className="rules-head">
        <h2 id="rules-title" className="section-title">
          Cómo se juega
        </h2>
        <p className="rules-intro">
          Push your luck con contrato en Stellar: cada subida es una
          transacción real, cada tirada la decide el ledger.
        </p>
      </div>
      <ol className="rules-list">
        <li>
          <strong>Sube un volcán.</strong> El contrato tira un número del 0 al
          99: si queda por debajo de la probabilidad de la cima, llegas y sumas
          sus puntos. Si no, erupción.
        </li>
        <li>
          <strong>Decide si seguir.</strong> Puedes acumular varias cimas en la
          misma expedición, pero cada cima baja 4 puntos la probabilidad de
          todos los volcanes (hasta un mínimo de 5 %).
        </li>
        <li>
          <strong>Baja a tiempo.</strong> Cobrar guarda los puntos de la
          expedición en tu total. Una erupción los pierde todos.
        </li>
        <li>
          <strong>Cuida la fecha.</strong> La expedición vence unas 24 horas
          después de tu última subida. Si vence, se pierde.
        </li>
      </ol>
    </section>
  );
}
