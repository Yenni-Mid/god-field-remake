import type { CardRegistry, PublicPendingTradeBuy } from "../../engine/types";
import { DetailCardBox } from "./CardTile";

interface TradeBuyModalProps {
  trade: PublicPendingTradeBuy;
  sellerName: string;
  myYen: number;
  registry: CardRegistry;
  onDecide: (accept: boolean) => void;
}

export function TradeBuyModal({
  trade,
  sellerName,
  myYen,
  registry,
  onDecide
}: TradeBuyModalProps) {
  const card = trade.revealedCardId ? registry.cardsById[trade.revealedCardId] : undefined;
  const canAfford = myYen >= trade.price;

  return (
    <div className="gf-modal-backdrop">
      <div className="gf-modal-card" style={{ maxWidth: 420 }}>
        <h3>Comprar (Buy)</h3>
        <p style={{ margin: "0 0 12px", fontSize: 15 }}>
          Carta revelada de <strong>{sellerName}</strong>. Seu saldo: <strong>${myYen}</strong>.
        </p>

        {card && (
          <div style={{ display: "flex", justifyContent: "center" }}>
            <DetailCardBox card={card} priceOverride={trade.price} />
          </div>
        )}

        <div className="gf-modal-actions">
          <button type="button" className="gf-btn" onClick={() => onDecide(false)}>
            Recusar
          </button>
          <button
            type="button"
            className="gf-btn gf-btn-primary"
            disabled={!canAfford}
            onClick={() => onDecide(true)}
          >
            Comprar por ${trade.price}
          </button>
        </div>
      </div>
    </div>
  );
}
