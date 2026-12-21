import type { Element } from "../../engine/types";
import { getDevilArtUrl, getGuardianArtUrl, getPhenomenonArtUrl } from "../art/cardArtMap";

export type VfxPopupKind =
  | "damage"
  | "dark_ko"
  | "safe"
  | "miss"
  | "heal_hp"
  | "heal_mp"
  | "gain_yen"
  | "cleanse"
  | "curse"
  | "reflect"
  | "ko"
  | "guardian"
  | "guardian_summon"
  | "guardian_leave"
  | "phenomenon"
  | "devil"
  | "boss_enrage";

export interface ActiveVfxPopup {
  id: number;
  kind: VfxPopupKind;
  element?: Element;
  value?: number;
  label?: string;
  sublabel?: string;
  curseKey?: string;
  guardianId?: string;
  guardianName?: string;
  guardianElement?: Element;
  devilId?: string;
  devilName?: string;
  isBlessing?: boolean;
  phenomenonId?: string;
  phenomenonEffect?: string;
  bounceCount?: number;
  ownerName?: string;
  side: "left" | "right" | "center";
}

export const CURSE_MINI_BG: Record<string, string> = {
  cold: "radial-gradient(circle at 45% 45%, #d9e4e8 0%, #6d7b82 65%, #37434a 100%)",
  fever: "radial-gradient(circle at 40% 50%, #e6b8ad 0%, #9a655c 62%, #5e3832 100%)",
  hell: "radial-gradient(circle at 50% 50%, #ffee55 0%, #ee5500 45%, #660800 100%)",
  heaven: "radial-gradient(circle at 50% 50%, #ffffff 0%, #aaddff 45%, #cceecc 100%)",
  fog: "linear-gradient(180deg, #b8d8ff 0%, #eef6ff 55%, #99bbee 100%)",
  flash: "radial-gradient(circle at 50% 50%, #ffffff 0%, #ffff44 45%, #ccaa00 100%)",
  dream: "repeating-linear-gradient(135deg, #fff5d6 0px, #ffaa33 10px, #b85d00 20px)",
  silence: "radial-gradient(circle at 40% 45%, #c7b0d6 0%, #6d4f80 65%, #372342 100%)"
};

function ElementalImpactBurst({ element }: { element: Element }) {
  switch (element) {
    case "fire":
      return (
        <svg className="gf-vfx-burst" viewBox="0 0 260 200" aria-hidden="true">
          <g className="gf-burst-scale">
            <path d="M130 14C96 58 68 88 86 134C98 164 120 180 130 184C158 176 186 144 176 104C168 78 148 56 142 26Z" fill="#ff5722" opacity="0.72" />
            <path d="M130 48C108 78 96 102 106 132C114 152 126 160 134 158C148 152 158 128 152 100Z" fill="#ffeb3b" opacity="0.88" />
            {[[48, 42], [210, 48], [34, 130], [224, 128], [84, 24], [184, 22]].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r={i % 2 === 0 ? 7 : 5} fill="#fde047" />
            ))}
          </g>
        </svg>
      );
    case "water":
      return (
        <svg className="gf-vfx-burst" viewBox="0 0 260 200" aria-hidden="true">
          <g className="gf-burst-scale">
            <ellipse cx="130" cy="100" rx="108" ry="66" fill="none" stroke="#38bdf8" strokeWidth="10" opacity="0.78" />
            <ellipse cx="130" cy="100" rx="74" ry="44" fill="#bae6fd" opacity="0.45" />
            {[[40, 62], [218, 56], [56, 150], [206, 148], [130, 18], [130, 182]].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r="9" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2.5" />
            ))}
          </g>
        </svg>
      );
    case "wood":
      return (
        <svg className="gf-vfx-burst" viewBox="0 0 260 200" aria-hidden="true">
          <g className="gf-burst-spin">
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <path
                key={deg}
                d="M130 100C148 64 176 48 196 36C180 68 158 90 130 100Z"
                fill={deg % 120 === 0 ? "#22c55e" : "#86efac"}
                stroke="#14532d"
                strokeWidth="2"
                transform={`rotate(${deg} 130 100)`}
              />
            ))}
          </g>
        </svg>
      );
    case "earth":
      return (
        <svg className="gf-vfx-burst" viewBox="0 0 260 200" aria-hidden="true">
          <g className="gf-burst-scale">
            <polygon points="40,148 66,86 92,148" fill="#8b5e34" stroke="#451a03" strokeWidth="3" />
            <polygon points="104,158 130,42 158,158" fill="#b07638" stroke="#451a03" strokeWidth="3" />
            <polygon points="168,148 194,78 220,148" fill="#785233" stroke="#451a03" strokeWidth="3" />
            <ellipse cx="130" cy="156" rx="108" ry="18" fill="none" stroke="#fde68a" strokeWidth="5" opacity="0.7" />
          </g>
        </svg>
      );
    case "light":
      return (
        <svg className="gf-vfx-burst" viewBox="0 0 260 200" aria-hidden="true">
          <g className="gf-burst-spin">
            {Array.from({ length: 8 }, (_, i) => (
              <polygon
                key={i}
                points="130,100 116,10 144,10"
                fill="#fef08a"
                opacity="0.82"
                transform={`rotate(${i * 45} 130 100)`}
              />
            ))}
            <circle cx="130" cy="100" r="42" fill="#ffffff" opacity="0.9" />
          </g>
        </svg>
      );
    case "dark":
      return (
        <svg className="gf-vfx-burst" viewBox="0 0 260 200" aria-hidden="true">
          <g className="gf-burst-scale">
            <circle cx="130" cy="100" r="88" fill="#6b21a8" opacity="0.62" />
            <circle cx="130" cy="100" r="56" fill="#090314" stroke="#e9d5ff" strokeWidth="4" />
            <circle cx="130" cy="100" r="102" fill="none" stroke="#c084fc" strokeWidth="3" strokeDasharray="16 10" />
          </g>
        </svg>
      );
    default:
      return (
        <svg className="gf-vfx-burst" viewBox="0 0 260 200" aria-hidden="true">
          <g className="gf-burst-slash">
            <circle cx="130" cy="100" r="68" fill="none" stroke="#ffffff" strokeWidth="6" opacity="0.8" />
            <path d="M36 168L224 32" stroke="#ffffff" strokeWidth="18" strokeLinecap="round" opacity="0.92" />
            <path d="M36 168L224 32" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />
            <path d="M62 42L198 158" stroke="#fef08a" strokeWidth="8" strokeLinecap="round" opacity="0.72" />
          </g>
        </svg>
      );
  }
}

export function BattleVfxLayer({
  popup,
  compactClash = false
}: {
  popup: ActiveVfxPopup | null;
  compactClash?: boolean;
}) {
  if (!popup) return null;

  // Fullscreen Celestial Guardian Summon Showcase
  if (popup.kind === "guardian_summon") {
    const gEl = popup.guardianElement ?? "light";
    const sparks = Array.from({ length: 8 }, (_, idx) => ({
      left: `${18 + idx * 9.5}%`,
      delay: `${(idx % 4) * 0.16}s`,
      size: idx % 2 === 0 ? 10 : 7
    }));
    return (
      <div key={popup.id} className={`gf-guardian-summon-stage el-${gEl}`} aria-live="polite">
        <div className="gf-summon-beam" aria-hidden="true" />
        <svg className="gf-summon-rings" viewBox="0 0 320 320" aria-hidden="true">
          <g className="gf-summon-rays">
            {Array.from({ length: 12 }, (_, i) => (
              <polygon
                key={i}
                points="160,160 148,14 172,14"
                fill="currentColor"
                opacity="0.24"
                transform={`rotate(${i * 30} 160 160)`}
              />
            ))}
          </g>
          <circle cx="160" cy="160" r="128" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="16 10" opacity="0.82" />
          <circle cx="160" cy="160" r="106" fill="none" stroke="#fffbe0" strokeWidth="2.5" opacity="0.9" />
        </svg>
        <div className="gf-summon-sparks" aria-hidden="true">
          {sparks.map((s, idx) => (
            <span
              key={idx}
              style={{ left: s.left, width: s.size, height: s.size, animationDelay: s.delay }}
            />
          ))}
        </div>
        <div className="gf-summon-portrait-wrap">
          {popup.guardianId && (
            <img
              src={getGuardianArtUrl(popup.guardianId)}
              alt={popup.guardianName ?? "Guardião"}
              className="gf-summon-portrait-img"
              draggable={false}
            />
          )}
        </div>
        <div className="gf-summon-caption">
          <div className="gf-summon-kicker">✦ GUARDIÃO INVOCADO ✦</div>
          <div className="gf-summon-name">{popup.guardianName ?? popup.label}</div>
          {popup.ownerName && <div className="gf-summon-owner">por {popup.ownerName}</div>}
          {popup.sublabel && <div className="gf-summon-sub">{popup.sublabel}</div>}
        </div>
      </div>
    );
  }

  // Fullscreen Devil / Grace Fairy Appearance Cinematic
  if (popup.kind === "devil") {
    const blessing = Boolean(popup.isBlessing);
    return (
      <div
        key={popup.id}
        className={`gf-devil-stage ${blessing ? "blessing" : ""}`}
        aria-live="polite"
      >
        <div className="gf-devil-backdrop" aria-hidden="true" />
        <div className="gf-devil-vortex" aria-hidden="true" />
        <div className="gf-devil-embers" aria-hidden="true">
          {Array.from({ length: 10 }, (_, idx) => (
            <span
              key={idx}
              style={{
                left: `${10 + idx * 8.5}%`,
                animationDelay: `${(idx % 5) * 0.14}s`
              }}
            />
          ))}
        </div>
        {popup.devilId && (
          <div className="gf-devil-portrait-wrap">
            <img
              src={getDevilArtUrl(popup.devilId)}
              alt={popup.devilName ?? (blessing ? "Fada da Graça" : "Demônio")}
              className="gf-summon-portrait-img"
              draggable={false}
            />
          </div>
        )}
        <div className="gf-devil-caption">
          <div className="gf-devil-kicker">
            {blessing
              ? "✦ FADA DA GRAÇA ✦"
              : popup.devilId
                ? "✦ DEMÔNIO DO APOCALIPSE ✦"
                : "✦ APOCALIPSE INICIADO ✦"}
          </div>
          <div className="gf-devil-name">
            {popup.devilName ?? (blessing ? "Fada da Graça" : "Era dos Demônios")}
          </div>
          <div className="gf-devil-sub">{popup.label}</div>
        </div>
      </div>
    );
  }

  // Fullscreen Global Phenomenon Climatic Cinematic
  if (popup.kind === "phenomenon") {
    const effectKey = popup.phenomenonEffect ?? "tornado";
    return (
      <div key={popup.id} className={`gf-phenomenon-stage phen-${effectKey}`} aria-live="polite">
        <div className="gf-phen-climate" aria-hidden="true">
          {effectKey === "meteor_shower" &&
            Array.from({ length: 6 }, (_, i) => (
              <span
                key={i}
                className="gf-meteor-streak"
                style={{ left: `${10 + i * 16}%`, animationDelay: `${i * 0.15}s` }}
              />
            ))}
          {effectKey === "blessing_rain" &&
            Array.from({ length: 14 }, (_, i) => (
              <span
                key={i}
                className="gf-rain-drop"
                style={{ left: `${4 + i * 7}%`, animationDelay: `${(i % 5) * 0.12}s` }}
              />
            ))}
          {effectKey === "solar_eclipse" && <div className="gf-eclipse-ring" />}
          {(effectKey === "tornado" || effectKey === "black_hole") && <div className="gf-vortex-ring" />}
        </div>
        {popup.phenomenonId && (
          <div className="gf-phen-portrait-wrap">
            <img
              src={getPhenomenonArtUrl(popup.phenomenonId)}
              alt={popup.label ?? "Fenômeno Global"}
              className="gf-summon-portrait-img"
              draggable={false}
            />
          </div>
        )}
        <div className="gf-phen-caption">
          <div className="gf-phen-kicker">✦ FENÔMENO GLOBAL ✦</div>
          <div className="gf-phen-text">{popup.label}</div>
        </div>
      </div>
    );
  }

  // Boss Phase 2 Enrage Shockwave
  if (popup.kind === "boss_enrage") {
    return (
      <div key={popup.id} className="gf-boss-enrage-stage" aria-live="polite">
        <div className="gf-enrage-shockwave" aria-hidden="true" />
        <div className="gf-enrage-banner">
          <div className="gf-enrage-kicker">⚠ FÚRIA DO CHEFE · FASE 2 ⚠</div>
          <div className="gf-enrage-text">{popup.label}</div>
        </div>
      </div>
    );
  }

  // Mirror Bounce Ping-Pong Deflection
  if (popup.kind === "reflect") {
    return (
      <div key={popup.id} className="gf-reflect-stage" aria-live="polite">
        <div className="gf-reflect-beam" aria-hidden="true" />
        <div className="gf-reflect-prism" aria-hidden="true" />
        <div className="gf-popup-reflect gf-reflect-badge">
          Refletido!{popup.bounceCount && popup.bounceCount > 1 ? ` ×${popup.bounceCount}` : ""}
        </div>
      </div>
    );
  }

  const posClass =
    popup.side === "left"
      ? "pos-left"
      : popup.side === "right"
        ? "pos-right"
        : "pos-center";

  const isSuppressedDuringClash =
    compactClash &&
    (popup.kind === "safe" ||
      popup.kind === "miss" ||
      popup.kind === "damage" ||
      popup.kind === "dark_ko" ||
      popup.kind === "heal_hp" ||
      popup.kind === "heal_mp" ||
      popup.kind === "gain_yen" ||
      popup.kind === "cleanse" ||
      popup.kind === "curse");

  const showBurst =
    popup.kind === "damage" ||
    popup.kind === "dark_ko" ||
    popup.kind === "safe";

  if (isSuppressedDuringClash) {
    if (!showBurst) return null;
    return (
      <div
        key={popup.id}
        className="gf-vfx-layer compact-clash-burst"
        aria-hidden="true"
      >
        <ElementalImpactBurst element={popup.element ?? "none"} />
      </div>
    );
  }

  return (
    <div key={popup.id} className={`gf-vfx-layer ${posClass}`} aria-live="polite">
      {showBurst && <ElementalImpactBurst element={popup.element ?? "none"} />}

      {popup.kind === "damage" && (
        <div className="gf-popup-damage">
          <div className="gf-popup-damage-num">{popup.value ?? 0}</div>
          <div className="gf-popup-damage-sub">dano</div>
        </div>
      )}

      {popup.kind === "dark_ko" && (
        <div className="gf-popup-damage gf-popup-dark-ko">
          <div className="gf-popup-damage-num">0</div>
          <div className="gf-popup-damage-sub">TREVAS!</div>
        </div>
      )}

      {popup.kind === "safe" && <div className="gf-popup-safe">Seguro</div>}
      {popup.kind === "miss" && <div className="gf-popup-miss">Errou</div>}
      {popup.kind === "ko" && <div className="gf-popup-ko">KO!</div>}
      {popup.kind === "heal_hp" && <div className="gf-popup-heal">{popup.value ?? 0}HP</div>}
      {popup.kind === "heal_mp" && <div className="gf-popup-mp">+{popup.value ?? 0}MP</div>}
      {popup.kind === "gain_yen" && <div className="gf-popup-yen">+${popup.value ?? 0}</div>}
      {popup.kind === "cleanse" && <div className="gf-popup-heal gf-popup-sm">Purificado!</div>}

      {popup.kind === "curse" && (
        <div className="gf-popup-curse">
          <div
            className="gf-popup-curse-thumb"
            style={{ background: CURSE_MINI_BG[popup.curseKey ?? "fog"] ?? CURSE_MINI_BG.fog }}
          />
          <div className="gf-popup-curse-text">{popup.label ?? "Maldição"}</div>
        </div>
      )}

      {popup.kind === "guardian" && popup.guardianId && (
        <div className={`gf-guardian-action-card el-${popup.guardianElement ?? "light"}`}>
          <div className="gf-guardian-action-avatar">
            <img
              src={getGuardianArtUrl(popup.guardianId)}
              alt={popup.guardianName ?? "Guardião"}
              draggable={false}
            />
          </div>
          <div className="gf-guardian-action-body">
            <div className="gf-popup-event-tag">✦ Guardião Ativado! ✦</div>
            <div className="gf-guardian-action-text">{popup.label}</div>
          </div>
        </div>
      )}

      {popup.kind === "guardian_leave" && (
        <div className="gf-guardian-leave-card">
          {popup.guardianId && (
            <div className="gf-guardian-leave-avatar">
              <img
                src={getGuardianArtUrl(popup.guardianId)}
                alt={popup.guardianName ?? "Guardião"}
                draggable={false}
              />
            </div>
          )}
          <div className="gf-guardian-action-body">
            <div className="gf-guardian-leave-tag">💔 Guardião partiu!</div>
            <div className="gf-guardian-action-text">{popup.label}</div>
          </div>
        </div>
      )}

      {popup.kind === "guardian" && !popup.guardianId && (
        <div className="gf-popup-event guardian">
          <div className="gf-popup-event-tag">Guardião!</div>
          <div className="gf-popup-event-text">{popup.label}</div>
        </div>
      )}
    </div>
  );
}
