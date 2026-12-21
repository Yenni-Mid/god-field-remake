import { useState } from "react";

interface ExchangeModalProps {
  initialHp: number;
  initialMp: number;
  initialYen: number;
  onConfirm: (hp: number, mp: number, yen: number) => void;
  onCancel: () => void;
}

export function ExchangeModal({
  initialHp,
  initialMp,
  initialYen,
  onConfirm,
  onCancel
}: ExchangeModalProps) {
  const total = initialHp + initialMp + initialYen;
  const [hp, setHp] = useState(Math.max(1, initialHp));
  const [mp, setMp] = useState(Math.max(0, initialMp));

  const yen = total - hp - mp;
  const valid = hp >= 1 && mp >= 0 && yen >= 0;

  return (
    <div className="gf-modal-backdrop">
      <div className="gf-modal-card" style={{ maxWidth: 460 }}>
        <h3>Trocar (Exchange)</h3>
        <p style={{ margin: "0 0 10px", fontSize: 15 }}>
          Redistribua a soma total de <strong>{total}</strong> (HP mínimo: 1).
        </p>

        <div className="gf-exchange-row">
          <span style={{ color: "#cc2222" }}>HP</span>
          <input
            type="range"
            min={1}
            max={Math.max(1, total - mp)}
            value={hp}
            onChange={(e) => setHp(Number(e.target.value))}
          />
          <strong style={{ textAlign: "right" }}>{hp}</strong>
        </div>

        <div className="gf-exchange-row">
          <span style={{ color: "#3355cc" }}>MP</span>
          <input
            type="range"
            min={0}
            max={Math.max(0, total - hp)}
            value={mp}
            onChange={(e) => setMp(Number(e.target.value))}
          />
          <strong style={{ textAlign: "right" }}>{mp}</strong>
        </div>

        <div className="gf-exchange-row">
          <span style={{ color: "#997700" }}>$</span>
          <div style={{ height: 8, background: "#dde8dd", borderRadius: 99, border: "1px solid #aaa" }}>
            <div
              style={{
                width: `${Math.max(0, Math.min(100, (yen / Math.max(1, total)) * 100))}%`,
                height: "100%",
                borderRadius: 99,
                background: "#ddaa22"
              }}
            />
          </div>
          <strong style={{ textAlign: "right" }}>${yen}</strong>
        </div>

        <div className="gf-modal-actions">
          <button type="button" className="gf-btn" onClick={onCancel}>
            Cancelar
          </button>
          <button
            type="button"
            className="gf-btn gf-btn-primary"
            disabled={!valid}
            onClick={() => onConfirm(hp, mp, yen)}
          >
            Confirmar Troca
          </button>
        </div>
      </div>
    </div>
  );
}
