import type { CardDefinition, Element } from "../../engine/types";
import { CardArtwork } from "./CardArtwork";
import { ElementIcon } from "./Icons";

export function formatShortStat(card: CardDefinition): string {
  if (card.type === "weapon") {
    const prefix = card.accuracy !== undefined && card.accuracy < 100 ? `${card.accuracy}%` : "";
    return `${prefix}${card.plus ? "+" : ""}ATK${card.power}`;
  }
  if (card.type === "armor") {
    if (card.tags.includes("reflect_all")) return "Espelho!";
    if (card.tags.includes("bounce_attack")) return "Refletir";
    if (card.tags.includes("reflect_elemental_double_physical")) return "Rachado";
    if (card.tags.includes("halve_damage_redraw")) return "½ Dano";
    return `DEF${card.power}`;
  }
  if (card.type === "miracle") {
    if (card.power > 0) {
      const prefix = card.accuracy !== undefined && card.accuracy < 100 ? `${card.accuracy}%` : "";
      return `${prefix}ATK${card.power}`;
    }
    return `${card.mpCost}MP`;
  }
  if (card.type === "trade") {
    if (card.tradeKind === "buy") return "Comprar";
    if (card.tradeKind === "sell") return "Vender";
    return "Trocar";
  }
  if (card.tags.includes("guardian")) return "Guardião";
  if (card.tags.includes("phenomenon")) return "Fenômeno";
  if (card.tags.includes("leaky_pouch")) return "Bolsa";
  if (card.tags.includes("buff")) return "Buff";
  if (card.tags.includes("economy")) return "+$";
  if (card.tags.includes("mp")) return "+MP";
  if (card.tags.includes("heal")) return "+HP";
  if (card.tags.includes("cleanse")) return "Cura";
  return "Item";
}

function getElementSquareClass(el: CardDefinition["element"]): string {
  if (el === "earth") return "stone";
  return el;
}

interface HandCardTileProps {
  card: CardDefinition;
  selected?: boolean;
  disabled?: boolean;
  disabledReason?: string;
  showDefenseHint?: "block" | "reflect" | null;
  animState?: "gift-enter" | "idle";
  onClick?: () => void;
  onHover?: (card: CardDefinition | null) => void;
}

export function HandCardTile({
  card,
  selected,
  disabled,
  disabledReason,
  showDefenseHint,
  animState = "idle",
  onClick,
  onHover
}: HandCardTileProps) {
  const elClass = card.element !== "none" ? `el-${card.element}` : "";
  const label = formatShortStat(card);
  const specialDefenseActive = !disabled && Boolean(showDefenseHint);
  // Matches godfield.net: trade & sundry cards show bare 80x80 tiles unless special defense hint is active
  const showStrip = specialDefenseActive || (card.type !== "trade" && card.type !== "sundry");
  const stripLabel = specialDefenseActive
    ? showDefenseHint === "reflect"
      ? "Refletir"
      : "Bloquear"
    : label;

  return (
    <button
      type="button"
      className={`gf-hand-tile ${disabled ? "is-disabled" : ""} ${
        animState === "gift-enter" ? "gf-card-gift-enter" : ""
      }`}
      aria-disabled={disabled || !onClick}
      onClick={() => {
        onHover?.(card);
        if (!disabled) onClick?.();
      }}
      onMouseEnter={() => onHover?.(card)}
      onMouseLeave={() => onHover?.(null)}
      onFocus={() => onHover?.(card)}
      onBlur={() => onHover?.(null)}
      title={disabledReason ? `${card.name} — ${disabledReason}` : `${card.name}: ${card.description}`}
    >
      <div className="gf-hand-art">
        <CardArtwork card={card} />
        {disabled && <div className="gf-hand-disabled-veil" />}
        {selected && <div className="gf-hand-selected-border" />}
      </div>
      {showStrip && (
        <div
          className={`gf-hand-strip ${
            specialDefenseActive ? `defense-special ${showDefenseHint}` : elClass
          }`}
        >
          {stripLabel}
        </div>
      )}
    </button>
  );
}

interface DetailCardBoxProps {
  card: CardDefinition;
  priceOverride?: number;
  elementTint?: Element;
}

export function DetailCardBox({ card, priceOverride, elementTint }: DetailCardBoxProps) {
  const effectiveEl: Element =
    elementTint && elementTint !== "none" ? elementTint : card.element;
  const elClass = effectiveEl !== "none" ? `el-${effectiveEl}` : "";
  const tintClass =
    elementTint && elementTint !== "none" ? `gf-el-tint el-tint-${elementTint}` : "";
  const displayName = card.type === "miracle" ? `<${card.name}>` : card.name;
  const price = priceOverride ?? card.price;
  const isMiracle = card.type === "miracle";

  return (
    <div className={`gf-detail-card ${tintClass}`}>
      <div className="gf-detail-art">
        <CardArtwork card={card} />
      </div>
      <div className="gf-detail-right">
        <div className={`gf-detail-title ${elClass}`}>{displayName}</div>
        <div className="gf-detail-body">
          <div className="gf-detail-body-text">
            <div className={`gf-detail-stat-row ${elClass}`}>
              {effectiveEl !== "none" && (
                <span className={`gf-el-square gf-el-sm ${getElementSquareClass(effectiveEl)}`}>
                  <ElementIcon element={effectiveEl} size={12} />
                </span>
              )}
              <span>{formatShortStat(card)}</span>
            </div>
            <div className="gf-detail-desc">{card.description}</div>
          </div>

          {isMiracle ? (
            <div className="gf-mp-cost-box">
              <span>Custo</span>
              <strong>{card.mpCost}MP</strong>
            </div>
          ) : (
            <div className="gf-price-circle">${price}</div>
          )}
        </div>
      </div>
    </div>
  );
}

export function PerformedMiracleBadge({
  card,
  selected,
  disabled,
  disabledReason,
  onClick,
  onHover
}: {
  card: CardDefinition;
  selected?: boolean;
  disabled?: boolean;
  disabledReason?: string;
  onClick?: () => void;
  onHover?: (card: CardDefinition | null) => void;
}) {
  const elClass = card.element !== "none" ? `el-${card.element}` : "";
  const isInteractive = Boolean(onClick);
  return (
    <button
      type="button"
      className={`gf-performed-tile ${isInteractive ? "interactive" : ""} ${
        disabled ? "is-disabled" : ""
      } ${selected ? "is-selected" : ""}`}
      aria-disabled={disabled || !onClick}
      onClick={() => {
        onHover?.(card);
        if (!disabled) onClick?.();
      }}
      onMouseEnter={() => onHover?.(card)}
      onMouseLeave={() => onHover?.(null)}
      onFocus={() => onHover?.(card)}
      onBlur={() => onHover?.(null)}
      title={
        disabledReason
          ? `<${card.name}> — ${disabledReason}`
          : `<${card.name}> (${card.mpCost}MP) — Milagre aprendido (uso ilimitado!)`
      }
    >
      <div className="gf-hand-art">
        <CardArtwork card={card} />
        {disabled && <div className="gf-hand-disabled-veil" />}
        {selected && <div className="gf-hand-selected-border" />}
        <span className="gf-performed-star" aria-hidden="true">
          ✦
        </span>
      </div>
      <div className={`gf-hand-strip ${elClass}`}>{formatShortStat(card)}</div>
    </button>
  );
}
