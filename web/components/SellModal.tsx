import { useState } from "react";
import type { CardInstance, CardRegistry } from "../../engine/types";
import { DetailCardBox } from "./CardTile";

interface SellModalProps {
  targetName: string;
  sellCardUid: string;
  hand: CardInstance[];
  registry: CardRegistry;
  onConfirm: (offeredCardUid: string) => void;
  onCancel: () => void;
}

export function SellModal({
  targetName,
  sellCardUid,
  hand,
  registry,
  onConfirm,
  onCancel
}: SellModalProps) {
  const candidates = hand.filter((c) => c.uid !== sellCardUid);
  const [selectedUid, setSelectedUid] = useState<string | null>(candidates[0]?.uid ?? null);

  return (
    <div className="gf-modal-backdrop">
      <div className="gf-modal-card">
        <h3>Vender para {targetName}</h3>
        <p style={{ margin: "0 0 12px", fontSize: 14 }}>
          Escolha qual carta forçar na compra. Se faltar <strong>$</strong>, cobra em{" "}
          <strong>MP</strong> e depois em <strong>HP</strong>!
        </p>

        <div className="gf-bible-grid" style={{ maxHeight: 360 }}>
          {candidates.map((inst) => {
            const def = registry.cardsById[inst.cardId];
            if (!def) return null;
            const selected = inst.uid === selectedUid;
            return (
              <button
                key={inst.uid}
                type="button"
                className="gf-staged-clickable"
                style={{
                  borderRadius: 6,
                  outline: selected ? "4px solid #008f6f" : "none",
                  outlineOffset: 1
                }}
                onClick={() => setSelectedUid(inst.uid)}
              >
                <DetailCardBox card={def} />
              </button>
            );
          })}
        </div>

        <div className="gf-modal-actions">
          <button type="button" className="gf-btn" onClick={onCancel}>
            Cancelar
          </button>
          <button
            type="button"
            className="gf-btn gf-btn-primary"
            disabled={!selectedUid}
            onClick={() => selectedUid && onConfirm(selectedUid)}
          >
            Forçar Venda
          </button>
        </div>
      </div>
    </div>
  );
}
