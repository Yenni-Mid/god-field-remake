import { useEffect, useMemo, useState } from "react";
import type {
  CardDefinition,
  CardRegistry,
  DevilDefinition,
  Element,
  GuardianDefinition,
  GuardianMove,
  PhenomenonDefinition
} from "../../engine/types";
import { ELEMENT_LABELS } from "../../engine/combat";
import { getDevilArtUrl, getGuardianArtUrl, getPhenomenonArtUrl } from "../art/cardArtMap";
import { DetailCardBox } from "./CardTile";
import { CardArtwork } from "./CardArtwork";
import { ElementIcon } from "./Icons";

type BibleTab =
  | "elements"
  | "curses"
  | "trade"
  | "weapons"
  | "armor"
  | "sundries"
  | "miracles"
  | "devils"
  | "guardians"
  | "phenomena";

const NAV_ITEMS: { key: BibleTab; label: string; large?: boolean; gap?: boolean }[] = [
  { key: "elements", label: "Elementos", large: true },
  { key: "curses", label: "Maldições", large: true },
  { key: "trade", label: "Negociação", gap: true },
  { key: "weapons", label: "Armas" },
  { key: "armor", label: "Armaduras" },
  { key: "sundries", label: "Consumíveis" },
  { key: "miracles", label: "Milagres" },
  { key: "devils", label: "Demônios", gap: true },
  { key: "guardians", label: "Guardiões", gap: true },
  { key: "phenomena", label: "Fenômenos" }
];

interface CurseEntry {
  key: string;
  name: string;
  color: string;
  bg: string;
  lines: string[];
}

const CURSE_LEFT: CurseEntry[] = [
  {
    key: "cold",
    name: "Frio",
    color: "#4a5d66",
    bg: "radial-gradient(circle at 45% 45%, #d9e4e8 0%, #6d7b82 65%, #37434a 100%)",
    lines: ["1 de dano por turno", "(vira Febre se piorar)"]
  },
  {
    key: "fever",
    name: "Febre",
    color: "#dd5544",
    bg: "radial-gradient(circle at 40% 50%, #e6b8ad 0%, #9a655c 62%, #5e3832 100%)",
    lines: ["2 de dano por turno", "(vira Inferno se piorar)"]
  },
  {
    key: "hell",
    name: "Inferno",
    color: "#3b2314",
    bg: "radial-gradient(circle at 50% 50%, #ffee55 0%, #ee5500 45%, #660800 100%)",
    lines: ["5 de dano por turno", "(vira Céu se piorar)"]
  },
  {
    key: "heaven",
    name: "Céu",
    color: "#3a4f45",
    bg: "radial-gradient(circle at 50% 50%, #ffffff 0%, #aaddff 45%, #cceecc 100%)",
    lines: ["HP +5 por turno", "(HP 0 se piorar — Convulsão)"]
  }
];

const CURSE_RIGHT: CurseEntry[] = [
  {
    key: "fog",
    name: "Névoa",
    color: "#5577ee",
    bg: "linear-gradient(180deg, #b8d8ff 0%, #eef6ff 55%, #99bbee 100%)",
    lines: ["Reduz a precisão dos", "ataques em 25%"]
  },
  {
    key: "flash",
    name: "Clarão",
    color: "#cccc00",
    bg: "radial-gradient(circle at 50% 50%, #ffffff 0%, #ffff44 45%, #ccaa00 100%)",
    lines: ["Apenas 1 artefato pode", "ser usado para defesa"]
  },
  {
    key: "dream",
    name: "Sonho",
    color: "#ee8800",
    bg: "repeating-linear-gradient(135deg, #fff5d6 0px, #ffaa33 10px, #b85d00 20px)",
    lines: ["Cartas compradas podem", "se transformar (50% chance)"]
  },
  {
    key: "silence",
    name: "Silêncio",
    color: "#9955cc",
    bg: "radial-gradient(circle at 40% 45%, #c7b0d6 0%, #6d4f80 65%, #372342 100%)",
    lines: ["Impede o uso de", "Milagres"]
  }
];

function GuardianBibleArt({ guardian, size }: { guardian: GuardianDefinition; size: number }) {
  const url = getGuardianArtUrl(guardian.id);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  if (!failed) {
    return (
      <img
        src={url}
        alt={guardian.name}
        width={size}
        height={size}
        draggable={false}
        className="gf-card-img"
        onError={() => setFailed(true)}
      />
    );
  }

  return <GuardianBibleSvg guardian={guardian} size={size} />;
}

function PhenomenonArt({ phenomenon }: { phenomenon: PhenomenonDefinition }) {
  const url = getPhenomenonArtUrl(phenomenon.id);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  if (!failed) {
    return (
      <img
        src={url}
        alt={phenomenon.name}
        draggable={false}
        className="gf-card-img"
        onError={() => setFailed(true)}
      />
    );
  }

  return <PhenomenonSvg phenomenon={phenomenon} />;
}

function formatGuardianMoveSummary(m: GuardianMove): string {
  switch (m.kind) {
    case "attack": {
      const acc = m.accuracy && m.accuracy < 100 ? `${m.accuracy}% ` : "";
      const aoe = m.aoe ? " todos" : "";
      const extra = m.drain
        ? " + drena"
        : m.onHitStatus
          ? ` + ${m.onHitStatus}`
          : "";
      return `${acc}ATK${m.power ?? 0}${aoe}${extra}`;
    }
    case "heal_hp":
      return `+${m.value ?? 0} HP`;
    case "heal_mp":
      return `+${m.value ?? 0} MP`;
    case "heal_hp_mp":
      return `+${m.value ?? 0} HP / +${Math.max(1, Math.ceil((m.value ?? 0) / 2))} MP`;
    case "cleanse_or_heal":
      return `Purifica ou +${m.value ?? 0} HP`;
    case "gain_yen":
      return `+¥${m.value ?? 0}`;
    case "steal_yen":
      return `Rouba ¥${m.value ?? 0}`;
    case "gift_opponent_yen":
      return `Dá ¥${m.value ?? 0} ao rival!`;
    case "inflict_status":
      return `Status: ${m.status ?? ""}`;
    case "inflict_disease":
      return `Doença: ${m.status ?? "cold"}`;
    case "draw_card":
      return `+${m.value ?? 1} carta${m.power ? ` & +${m.power} HP` : ""}`;
    case "random_miracle":
      return "Milagre aleatório grátis!";
    case "grant_adrenaline":
      return `Adrenalina${m.value ? ` +${m.value} HP` : ""}`;
    case "drain_hp":
      return `Drena ${m.value ?? 0} HP`;
    default:
      return "";
  }
}

function DevilBibleArt({ devil, size }: { devil: DevilDefinition; size: number }) {
  const url = getDevilArtUrl(devil.id);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  if (!failed) {
    return (
      <img
        src={url}
        alt={devil.name}
        width={size}
        height={size}
        draggable={false}
        className="gf-card-img"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <svg viewBox="0 0 80 80" width={size} height={size} aria-hidden="true">
      <rect width="80" height="80" fill="#3b0a2a" />
      <circle cx="40" cy="44" r="22" fill="#991b1b" />
      <polygon points="24,26 16,10 34,22" fill="#facc15" />
      <polygon points="56,26 64,10 46,22" fill="#facc15" />
      <circle cx="32" cy="40" r="4" fill="#fde047" />
      <circle cx="48" cy="40" r="4" fill="#fde047" />
    </svg>
  );
}

function GuardianBibleSvg({ guardian, size }: { guardian: GuardianDefinition; size: number }) {
  const palette: Record<string, { c1: string; c2: string; accent: string }> = {
    guard_fogo: { c1: "#ffee99", c2: "#cc2200", accent: "#ff6600" },
    guard_agua: { c1: "#e0f7ff", c2: "#0055aa", accent: "#38bdf8" },
    guard_madeira: { c1: "#f5e6b3", c2: "#7c4a12", accent: "#4ade80" },
    guard_terra: { c1: "#f4e1c1", c2: "#6b4f2d", accent: "#e0a557" },
    guard_luz: { c1: "#fffbe6", c2: "#d4a800", accent: "#ffe866" },
    guard_trevas: { c1: "#e9d5ff", c2: "#3b0764", accent: "#c084fc" }
  };
  const p = palette[guardian.id] ?? palette.guard_luz;

  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true">
      <defs>
        <radialGradient id={`gbg_${guardian.id}_${size}`} cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor={p.c1} />
          <stop offset="100%" stopColor={p.c2} />
        </radialGradient>
      </defs>
      <rect width="120" height="120" fill={`url(#gbg_${guardian.id}_${size})`} />
      <circle cx="60" cy="60" r="46" fill="none" stroke="#ffffff" strokeWidth="3" opacity="0.5" />
      <circle cx="60" cy="60" r="36" fill="none" stroke="#fff8d6" strokeWidth="2" strokeDasharray="6 5" opacity="0.7" />
      {/* Deity silhouette */}
      <path d="M36 96C36 72 44 58 60 58C76 58 84 72 84 96Z" fill="rgba(255,255,255,0.28)" stroke="#ffffff" strokeWidth="2" />
      <circle cx="60" cy="40" r="15" fill={p.accent} stroke="#ffffff" strokeWidth="2.5" />
      <path d="M40 34L60 12L80 34" fill="none" stroke="#fffbe6" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="22" cy="24" r="6" fill="#ffffff" opacity="0.55" />
      <circle cx="98" cy="24" r="6" fill="#ffffff" opacity="0.55" />
      <circle cx="22" cy="96" r="6" fill="#ffffff" opacity="0.55" />
      <circle cx="98" cy="96" r="6" fill="#ffffff" opacity="0.55" />
    </svg>
  );
}

function PhenomenonSvg({ phenomenon }: { phenomenon: PhenomenonDefinition }) {
  switch (phenomenon.effect) {
    case "tornado":
      return (
        <svg viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true">
          <rect width="80" height="80" fill="#64748b" />
          <path d="M10 14H70L54 34H26Z" fill="#cbd5e1" />
          <path d="M20 34H60L48 52H32Z" fill="#94a3b8" />
          <path d="M30 52H50L40 74Z" fill="#f8fafc" />
        </svg>
      );
    case "gold_mountain":
      return (
        <svg viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true">
          <rect width="80" height="80" fill="#7c5c10" />
          <polygon points="40,10 74,72 6,72" fill="#facc15" stroke="#fef08a" strokeWidth="2" />
          <polygon points="40,10 56,72 24,72" fill="#fef08a" opacity="0.55" />
          <circle cx="40" cy="46" r="8" fill="#ffffff" opacity="0.65" />
        </svg>
      );
    case "dense_fog":
      return (
        <svg viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true">
          <rect width="80" height="80" fill="#475569" />
          <ellipse cx="28" cy="30" rx="28" ry="16" fill="#e2e8f0" opacity="0.7" />
          <ellipse cx="52" cy="52" rx="30" ry="18" fill="#f1f5f9" opacity="0.8" />
          <ellipse cx="32" cy="64" rx="24" ry="12" fill="#cbd5e1" opacity="0.85" />
        </svg>
      );
    case "black_hole":
      return (
        <svg viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true">
          <rect width="80" height="80" fill="#2e1065" />
          <circle cx="40" cy="40" r="28" fill="#6b21a8" opacity="0.75" />
          <circle cx="40" cy="40" r="18" fill="#090314" stroke="#d8b4fe" strokeWidth="2" />
        </svg>
      );
    case "blessing_rain":
      return (
        <svg viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true">
          <rect width="80" height="80" fill="#0ea5e9" />
          <path d="M18 16L12 36M38 12L30 40M58 18L52 44M26 42L18 68M48 44L40 70M66 46L58 72" stroke="#e0f2fe" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="40" cy="14" rx="30" ry="12" fill="#ffffff" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true">
          <rect width="80" height="80" fill="#831843" />
          <circle cx="40" cy="40" r="28" fill="none" stroke="#f9a8d4" strokeWidth="4" strokeDasharray="10 6" />
          <circle cx="40" cy="40" r="16" fill="none" stroke="#fdf2f8" strokeWidth="3" strokeDasharray="6 4" />
          <circle cx="40" cy="40" r="6" fill="#ffffff" />
        </svg>
      );
  }
}

interface BibleViewProps {
  registry: CardRegistry;
}

export function BibleView({ registry }: BibleViewProps) {
  const [tab, setTab] = useState<BibleTab>("elements");
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [originFilter, setOriginFilter] = useState<"all" | "official" | "custom">("all");
  const [elementFilter, setElementFilter] = useState<"all" | Element>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGuardianId, setSelectedGuardianId] = useState<string>(
    registry.guardians[0]?.id ?? ""
  );
  const [selectedPhenomenonId, setSelectedPhenomenonId] = useState<string>(
    registry.phenomena[0]?.id ?? ""
  );
  const [selectedDevilId, setSelectedDevilId] = useState<string>(
    registry.devils[0]?.id ?? ""
  );

  const totalWeight = useMemo(
    () => registry.cards.reduce((sum, c) => sum + c.weight, 0),
    [registry.cards]
  );

  const cardsByTab = useMemo(
    () => ({
      trade: registry.cards.filter((c) => c.type === "trade"),
      weapons: registry.cards.filter((c) => c.type === "weapon"),
      armor: registry.cards.filter((c) => c.type === "armor"),
      sundries: registry.cards.filter((c) => c.type === "sundry"),
      miracles: registry.cards.filter((c) => c.type === "miracle")
    }),
    [registry.cards]
  );

  const handleTabChange = (next: BibleTab) => {
    setTab(next);
    setOriginFilter("all");
    setElementFilter("all");
    setSearchQuery("");
    if (
      next === "trade" ||
      next === "weapons" ||
      next === "armor" ||
      next === "sundries" ||
      next === "miracles"
    ) {
      const list = cardsByTab[next];
      setSelectedCardId(list[0]?.id ?? null);
    } else {
      setSelectedCardId(null);
    }
  };

  const filteredCatalog = useMemo(() => {
    if (tab !== "weapons" && tab !== "armor" && tab !== "sundries" && tab !== "miracles") {
      return [];
    }
    const q = searchQuery.trim().toLowerCase();
    return cardsByTab[tab].filter((c) => {
      if (originFilter === "official" && c.namespace !== "official") return false;
      if (originFilter === "custom" && c.namespace !== "custom") return false;
      if (elementFilter !== "all" && c.element !== elementFilter) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [tab, cardsByTab, originFilter, elementFilter, searchQuery]);

  useEffect(() => {
    if (tab !== "weapons" && tab !== "armor" && tab !== "sundries" && tab !== "miracles") return;
    if (filteredCatalog.length > 0 && !filteredCatalog.some((c) => c.id === selectedCardId)) {
      setSelectedCardId(filteredCatalog[0].id);
    }
  }, [tab, filteredCatalog, selectedCardId]);

  const activeCard: CardDefinition | null = selectedCardId
    ? registry.cardsById[selectedCardId] ?? null
    : null;
  const activeGuardian: GuardianDefinition | null =
    registry.guardiansById[selectedGuardianId] ?? registry.guardians[0] ?? null;
  const activePhenomenon: PhenomenonDefinition | null =
    registry.phenomenaById[selectedPhenomenonId] ?? registry.phenomena[0] ?? null;
  const activeDevil: DevilDefinition | null =
    registry.devilsById[selectedDevilId] ?? registry.devils[0] ?? null;

  const formatGiftRate = (card: CardDefinition) => {
    const pct = ((card.weight / Math.max(1, totalWeight)) * 100).toFixed(1);
    const denom = Math.max(1, Math.round(totalWeight / card.weight));
    return `Taxa de Obtenção: 1/${denom} (${pct}%)`;
  };

  return (
    <div className="gf-bible-overlay" role="dialog" aria-label="Bíblia do God Field Remake">
      {/* Left Navigation Sidebar (10 tabs matching godfield.net) */}
      <nav className="gf-bible-sidebar">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={[
              "gf-bible-nav-btn",
              item.large ? "large" : "",
              item.gap ? "group-gap" : "",
              tab === item.key ? "active" : ""
            ]
              .filter(Boolean)
              .join(" ")}
            onClick={() => handleTabChange(item.key)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {/* Right Content Area */}
      <main className="gf-bible-content">
        {/* ELEMENTS */}
        {tab === "elements" && (
          <>
            <div className="gf-bible-inspector-empty" />
            <div className="gf-bible-rule-table">
              <div className="gf-bible-rule-row">
                <span style={{ width: 20 }} />
                <span>Ataques Não-elementais (NE) podem ser defendidos por qualquer elemento.</span>
              </div>
              <div className="gf-bible-rule-row">
                <span className="gf-el-square fire">
                  <ElementIcon element="fire" size={14} />
                </span>
                <span>
                  Ataques de <strong style={{ color: "#ff5555" }}>Fogo</strong> podem ser defendidos por{" "}
                  <strong style={{ color: "#5566ff" }}>Água</strong>.
                </span>
              </div>
              <div className="gf-bible-rule-row">
                <span className="gf-el-square water">
                  <ElementIcon element="water" size={14} />
                </span>
                <span>
                  Ataques de <strong style={{ color: "#5566ff" }}>Água</strong> podem ser defendidos por{" "}
                  <strong style={{ color: "#ff5555" }}>Fogo</strong>.
                </span>
              </div>
              <div className="gf-bible-rule-row">
                <span className="gf-el-square wood">
                  <ElementIcon element="wood" size={14} />
                </span>
                <span>
                  Ataques de <strong style={{ color: "#ee8800" }}>Madeira</strong> podem ser defendidos por{" "}
                  <strong style={{ color: "#6688aa" }}>Pedra</strong>.
                </span>
              </div>
              <div className="gf-bible-rule-row">
                <span className="gf-el-square stone">
                  <ElementIcon element="earth" size={14} />
                </span>
                <span>
                  Ataques de <strong style={{ color: "#6688aa" }}>Pedra</strong> podem ser defendidos por{" "}
                  <strong style={{ color: "#ee8800" }}>Madeira</strong>.
                </span>
              </div>
              <div className="gf-bible-rule-row">
                <span className="gf-el-square light">
                  <ElementIcon element="light" size={14} />
                </span>
                <span>
                  Ataques de <strong style={{ color: "#b5b500" }}>Luz</strong> não podem ser defendidos por
                  nenhum elemento comum (só Super Espelho).
                </span>
              </div>
              <div className="gf-bible-rule-row">
                <span className="gf-el-square dark">
                  <ElementIcon element="dark" size={14} />
                </span>
                <span>
                  Ataques de <strong style={{ color: "#9944bb" }}>Escuridão</strong> podem ser defendidos
                  por qualquer elemento, mas se atingir (1+ dano), o HP vai para 0.
                </span>
              </div>
            </div>

            <div className="gf-bible-rule-solo">
              Se diferentes elementos forem usados em conjunto, tornam-se NE (Sem Elemento).
            </div>
            <div className="gf-bible-rule-solo">
              <span>
                <strong style={{ color: "#b5b500" }}>Luz</strong> pode ser substituída por{" "}
                <strong style={{ color: "#ff5555" }}>Fogo</strong>,{" "}
                <strong style={{ color: "#5566ff" }}>Água</strong>,{" "}
                <strong style={{ color: "#ee8800" }}>Madeira</strong> ou{" "}
                <strong style={{ color: "#6688aa" }}>Pedra</strong> ao combinar armas.
              </span>
            </div>
          </>
        )}

        {/* CURSES */}
        {tab === "curses" && (
          <>
            <div className="gf-bible-inspector-empty" style={{ height: 52 }} />
            <div className="gf-curse-grid">
              {[0, 1, 2, 3].map((row) => {
                const left = CURSE_LEFT[row];
                const right = CURSE_RIGHT[row];
                return (
                  <div key={row} style={{ display: "contents" }}>
                    <div className="gf-curse-card">
                      <div className="gf-curse-thumb" style={{ background: left.bg }} />
                      <div className="gf-curse-title" style={{ color: left.color }}>
                        {left.name}
                      </div>
                      <div className="gf-curse-desc" style={{ color: left.color }}>
                        <div>
                          {left.lines.map((l) => (
                            <div key={l}>{l}</div>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="gf-curse-card">
                      <div className="gf-curse-thumb" style={{ background: right.bg }} />
                      <div className="gf-curse-title" style={{ color: right.color }}>
                        {right.name}
                      </div>
                      <div className="gf-curse-desc" style={{ color: right.color }}>
                        <div>
                          {right.lines.map((l) => (
                            <div key={l}>{l}</div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="gf-bible-rule-solo">
              Doenças pioram naturalmente a cada turno com 5% de chance.
            </div>
            <div className="gf-bible-rule-solo">
              Doenças pioram imediatamente ao contrair outra doença (Céu → HP 0).
            </div>
            <div className="gf-bible-rule-solo">
              Sob Névoa, ataques e milagres ofensivos perdem 25% de precisão (mínimo 25%).
            </div>
          </>
        )}

        {/* TRADE */}
        {tab === "trade" && (
          <>
            <div className="gf-bible-inspector">
              {activeCard && <DetailCardBox card={activeCard} />}
            </div>

            <div className="gf-trade-rows">
              <div className="gf-trade-row">
                {cardsByTab.trade.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    className={`gf-bible-icon-btn ${activeCard?.id === card.id ? "selected" : ""}`}
                    onClick={() => setSelectedCardId(card.id)}
                    title={card.name}
                  >
                    <CardArtwork card={card} />
                  </button>
                ))}
              </div>
            </div>

            <div className="gf-bible-rule-solo">
              Vender (Sell): força o alvo a pagar em $; se faltar, cobra a diferença em MP e depois em HP.
            </div>
            <div className="gf-bible-rule-solo">
              Super Espelho pode refletir Vender (Sell) de volta para quem usou!
            </div>
          </>
        )}

        {/* WEAPONS / ARMOR / SUNDRIES / MIRACLES */}
        {(tab === "weapons" || tab === "armor" || tab === "sundries" || tab === "miracles") && (
          <>
            <div className="gf-bible-inspector">
              {activeCard && (
                <>
                  <DetailCardBox card={activeCard} />
                  <div className="gf-bible-rate-bar">
                    <span>{formatGiftRate(activeCard)}</span>
                    <span
                      className={`gf-ns-badge ${
                        activeCard.namespace === "custom" ? "custom" : "official"
                      }`}
                    >
                      {activeCard.namespace === "custom" ? "Custom" : "Oficial"}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="gf-bible-filters">
              <div className="gf-bible-filter-row">
                <div className="gf-bible-chip-group">
                  {([
                    ["all", "Todos"],
                    ["official", "Oficiais"],
                    ["custom", "Expansão"]
                  ] as const).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      className={`gf-bible-chip ${originFilter === key ? "active" : ""}`}
                      onClick={() => setOriginFilter(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <input
                  type="search"
                  className="gf-bible-search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar carta..."
                  aria-label="Buscar carta"
                />
                <span className="gf-bible-count">
                  {filteredCatalog.length === 1 ? "1 carta" : `${filteredCatalog.length} cartas`}
                </span>
              </div>

              <div className="gf-bible-filter-row elements">
                {([
                  ["all", "Todos"],
                  ["none", "NE"],
                  ["fire", "Fogo"],
                  ["water", "Água"],
                  ["wood", "Madeira"],
                  ["earth", "Terra"],
                  ["light", "Luz"],
                  ["dark", "Trevas"]
                ] as const).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`gf-bible-el-chip el-${key} ${elementFilter === key ? "active" : ""}`}
                    onClick={() => setElementFilter(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="gf-bible-icon-grid" style={{ maxHeight: tab === "miracles" ? 344 : 450 }}>
              {filteredCatalog.length === 0 ? (
                <div className="gf-bible-empty">Nenhuma carta encontrada para esse filtro.</div>
              ) : (
                filteredCatalog.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    className={`gf-bible-icon-btn ${activeCard?.id === card.id ? "selected" : ""}`}
                    onClick={() => setSelectedCardId(card.id)}
                    title={card.name}
                  >
                    <CardArtwork card={card} />
                  </button>
                ))
              )}
            </div>

            {tab === "miracles" && (
              <>
                <div className="gf-bible-rule-solo">
                  Milagres consomem MP ao serem lançados e ficam bloqueados sob Silêncio.
                </div>
                <div className="gf-bible-rule-solo">
                  Apenas o Super Espelho pode refletir milagres ofensivos (o Escudo Espelhado só reflete armas).
                </div>
              </>
            )}
          </>
        )}

        {/* DEVILS */}
        {tab === "devils" && (
          <>
            <div className="gf-bible-inspector">
              {activeDevil && (
                <>
                  <div className="gf-detail-card">
                    <div className="gf-detail-art">
                      <DevilBibleArt devil={activeDevil} size={80} />
                    </div>
                    <div className="gf-detail-right">
                      <div className="gf-detail-title el-dark">{activeDevil.name}</div>
                      <div className="gf-detail-body">
                        <div className="gf-detail-body-text">
                          <div className="gf-detail-desc">{activeDevil.description}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="gf-bible-rate-bar">
                    Chance: {activeDevil.rateLabel ?? "Apocalipse"} (25% total ao comprar)
                  </div>
                </>
              )}
            </div>

            <div className="gf-devils-row">
              {registry.devils.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className={`gf-bible-icon-btn gf-devil-tile ${
                    activeDevil?.id === d.id ? "selected" : ""
                  }`}
                  onClick={() => setSelectedDevilId(d.id)}
                  title={d.name}
                >
                  <DevilBibleArt devil={d} size={80} />
                </button>
              ))}
            </div>

            <div className="gf-bible-rule-solo">
              Indefensável! A partir do Apocalipse (G.F.100 por padrão), cada carta comprada tem 25% de chance de invocar uma entidade — incluindo a benéfica Fada da Graça!
            </div>
            <div className="gf-bible-rule-solo">
              Você pode ativar ou desativar o Apocalipse nas opções da sala de Treinamento ou Privada.
            </div>
          </>
        )}

        {/* GUARDIANS (exact step_94_shot_2.png layout) */}
        {tab === "guardians" && activeGuardian && (
          <>
            <div className="gf-bible-inspector">
              <div className="gf-detail-card">
                <div className="gf-detail-art">
                  <GuardianBibleArt guardian={activeGuardian} size={80} />
                </div>
                <div className="gf-detail-right">
                  <div className={`gf-detail-title el-${activeGuardian.element}`}>
                    {activeGuardian.name}
                  </div>
                  <div className="gf-detail-body">
                    <div className="gf-detail-body-text">
                      <div className="gf-detail-desc">{activeGuardian.description}</div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="gf-bible-rate-bar">
                25% após turno rival · 10% de fugir ao sofrer dano
              </div>
            </div>

            <div className="gf-guardians-split">
              <div className="gf-guardian-grid">
                {registry.guardians.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className={`gf-guardian-tile ${activeGuardian.id === g.id ? "selected" : ""}`}
                    onClick={() => setSelectedGuardianId(g.id)}
                    title={g.name}
                  >
                    <GuardianBibleArt guardian={g} size={92} />
                  </button>
                ))}
              </div>

              <div className="gf-guardian-showcase">
                <div className="gf-guardian-portrait-frame">
                  <GuardianBibleArt guardian={activeGuardian} size={224} />
                </div>
                <div className="gf-detail-card">
                  <div className="gf-detail-art">
                    <GuardianBibleArt guardian={activeGuardian} size={80} />
                  </div>
                  <div className="gf-detail-right">
                    <div className={`gf-detail-title el-${activeGuardian.element}`}>
                      {activeGuardian.name}
                    </div>
                    <div className="gf-detail-body">
                      <div className="gf-detail-body-text">
                        <div className="gf-detail-stat-row" style={{ fontSize: 14 }}>
                          Governa {activeGuardian.domain ?? ELEMENT_LABELS[activeGuardian.element]}
                        </div>
                        <div className="gf-detail-desc">{activeGuardian.originalName}</div>
                      </div>
                    </div>
                  </div>
                </div>
                {activeGuardian.moves && activeGuardian.moves.length > 0 && (
                  <div className="gf-guardian-moves-list">
                    <div className="gf-guardian-moves-hdr">
                      Ações possíveis (defensáveis / refletíveis!)
                    </div>
                    {activeGuardian.moves.map((m) => (
                      <div key={m.name} className="gf-guardian-move-row">
                        <span className="gf-gm-name">{m.name}</span>
                        <span className="gf-gm-desc">{formatGuardianMoveSummary(m)}</span>
                        <span className="gf-gm-pct">{m.weight}%</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* PHENOMENA (exact step_69_shot_9.png layout) */}
        {tab === "phenomena" && activePhenomenon && (
          <>
            <div className="gf-bible-inspector">
              <div className="gf-detail-card">
                <div className="gf-detail-art">
                  <PhenomenonArt phenomenon={activePhenomenon} />
                </div>
                <div className="gf-detail-right">
                  <div className="gf-detail-title">{activePhenomenon.name}</div>
                  <div className="gf-detail-body">
                    <div className="gf-detail-body-text">
                      <div className="gf-detail-desc">{activePhenomenon.description}</div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="gf-bible-rate-bar">Acionado pelo Fio do Destino</div>
            </div>

            <div className="gf-phenomena-grid">
              {registry.phenomena.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`gf-phenomenon-tile ${activePhenomenon.id === p.id ? "selected" : ""}`}
                  onClick={() => setSelectedPhenomenonId(p.id)}
                  title={p.name}
                >
                  <div className="gf-phenomenon-inner">
                    <PhenomenonArt phenomenon={p} />
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
