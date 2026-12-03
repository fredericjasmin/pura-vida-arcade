import { explorerContractUrl } from "../config";
import { RPC_URL } from "../config";
import { VolcanoMark } from "./glyphs";

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <VolcanoMark className="footer-mark" />
          <span>
            Volcán, un juego de Pura Vida Arcade sobre Soroban en Stellar
            Testnet. Los puntos no tienen valor monetario.
          </span>
        </div>
        <div className="footer-links">
          <a href={explorerContractUrl()} target="_blank" rel="noopener noreferrer">
            Contrato en stellar.expert
          </a>
          <a href={RPC_URL} target="_blank" rel="noopener noreferrer">
            RPC de testnet
          </a>
        </div>
      </div>
    </footer>
  );
}
