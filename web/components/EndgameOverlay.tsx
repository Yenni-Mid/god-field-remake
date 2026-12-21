import type { GameMode, TeamId } from "../../engine/types";

interface DeathCinematicOverlayProps {
  playerName: string;
  reason?: string;
  onSkip: () => void;
}

const SOUL_WISPS = Array.from({ length: 12 }, (_, idx) => ({
  left: `${8 + idx * 7.6}%`,
  size: 8 + (idx % 3) * 5,
  delay: `${(idx % 5) * 0.18}s`,
  duration: `${1.8 + (idx % 4) * 0.35}s`
}));

export function DeathCinematicOverlay({
  playerName,
  reason,
  onSkip
}: DeathCinematicOverlayProps) {
  return (
    <div
      className="gf-death-stage"
      role="button"
      tabIndex={0}
      aria-label="Você caiu! Clique para avançar"
      onClick={onSkip}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onSkip();
      }}
    >
      <div className="gf-death-backdrop" aria-hidden="true" />

      {/* Expanding crimson fracture cracks */}
      <svg className="gf-death-cracks" viewBox="0 0 1080 660" aria-hidden="true">
        <g stroke="#ef4444" strokeLinecap="round" fill="none">
          <path d="M540 330 L420 210 L350 185 L270 110" strokeWidth="5" opacity="0.72" />
          <path d="M540 330 L670 198 L745 170 L830 96" strokeWidth="4.5" opacity="0.68" />
          <path d="M540 330 L390 365 L280 340 L170 400" strokeWidth="4" opacity="0.62" />
          <path d="M540 330 L690 370 L815 352 L925 412" strokeWidth="4.5" opacity="0.65" />
          <path d="M540 330 L470 460 L440 565" strokeWidth="3.5" opacity="0.58" />
          <path d="M540 330 L620 470 L668 575" strokeWidth="3.5" opacity="0.58" />
        </g>
        <g stroke="#fecaca" strokeLinecap="round" fill="none" opacity="0.55">
          <path d="M540 330 L420 210 L350 185" strokeWidth="1.8" />
          <path d="M540 330 L670 198 L745 170" strokeWidth="1.8" />
          <path d="M540 330 L390 365 L280 340" strokeWidth="1.4" />
          <path d="M540 330 L690 370 L815 352" strokeWidth="1.4" />
        </g>
      </svg>

      {/* Rising spirit wisps */}
      <div className="gf-death-wisps" aria-hidden="true">
        {SOUL_WISPS.map((w, i) => (
          <span
            key={i}
            style={{
              left: w.left,
              width: w.size,
              height: w.size,
              animationDelay: w.delay,
              animationDuration: w.duration
            }}
          />
        ))}
      </div>

      {/* Shattering golden halo + spirit skull crest */}
      <div className="gf-death-emblem" aria-hidden="true">
        <svg viewBox="0 0 260 220" width="230" height="196">
          <defs>
            <radialGradient id="gf_skull_glow" cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="#fecaca" stopOpacity="0.95" />
              <stop offset="48%" stopColor="#dc2626" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#450a0a" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="gf_halo_grad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
            <linearGradient id="gf_skull_fill" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="65%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#64748b" />
            </linearGradient>
          </defs>

          <circle cx="130" cy="118" r="92" fill="url(#gf_skull_glow)" />

          {/* Left half of shattered prophet halo */}
          <g className="gf-halo-left">
            <path
              d="M66 56 A68 20 0 0 1 129 36 L124 46 A54 13 0 0 0 80 58 Z"
              fill="url(#gf_halo_grad)"
              stroke="#451a03"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </g>
          {/* Right half of shattered prophet halo */}
          <g className="gf-halo-right">
            <path
              d="M133 36 A68 20 0 0 1 194 56 L180 58 A54 13 0 0 0 137 46 Z"
              fill="url(#gf_halo_grad)"
              stroke="#451a03"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </g>

          {/* Spirit Skull Crest */}
          <g className="gf-death-skull">
            <path
              d="M130 68 C88 68 62 96 62 130 C62 152 74 169 88 176 L88 194 C88 201 94 206 101 206 L159 206 C166 206 172 201 172 194 L172 176 C186 169 198 152 198 130 C198 96 172 68 130 68 Z"
              fill="url(#gf_skull_fill)"
              stroke="#1e1b24"
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <ellipse cx="104" cy="132" rx="18" ry="20" fill="#1e0a14" />
            <ellipse cx="156" cy="132" rx="18" ry="20" fill="#1e0a14" />
            <circle cx="104" cy="132" r="5" fill="#ef4444" />
            <circle cx="156" cy="132" r="5" fill="#ef4444" />
            <polygon points="130,146 121,164 139,164" fill="#1e0a14" />
            <line x1="112" y1="184" x2="112" y2="205" stroke="#1e1b24" strokeWidth="4" />
            <line x1="130" y1="182" x2="130" y2="205" stroke="#1e1b24" strokeWidth="4" />
            <line x1="148" y1="184" x2="148" y2="205" stroke="#1e1b24" strokeWidth="4" />
          </g>
        </svg>
      </div>

      <div className="gf-death-caption">
        <div className="gf-death-kicker">✦ PROFETA ELIMINADO ✦</div>
        <h2 className="gf-death-title">VOCÊ CAIU!</h2>
        <div className="gf-death-sub">{playerName} foi derrotado</div>
        {reason && <div className="gf-death-reason">{reason}</div>}
        <div className="gf-cinematic-skip">Clique para avançar</div>
      </div>
    </div>
  );
}

interface WinnerFinaleOverlayProps {
  mode: GameMode;
  victoryTitle: string;
  winnerName: string | null;
  winnerColor: string;
  winnerTeam: TeamId | null;
  winningTeamNames: string[];
  isSelfWinner: boolean;
  isDraw: boolean;
  isBossWin: boolean;
  turnNumber: number;
  mvpName: string | null;
  onContinue: () => void;
}

const CONFETTI_COLORS = ["#facc15", "#10b981", "#38bdf8", "#f97316", "#fde047", "#ec4899"];
const CONFETTI_PIECES = Array.from({ length: 24 }, (_, idx) => ({
  left: `${3 + idx * 4.1}%`,
  color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
  delay: `${(idx % 6) * 0.22}s`,
  duration: `${2.1 + (idx % 4) * 0.45}s`,
  rotate: `${(idx % 2 === 0 ? 1 : -1) * (140 + (idx % 5) * 45)}deg`,
  width: idx % 3 === 0 ? 12 : 8,
  height: idx % 3 === 0 ? 12 : 18
}));

const BOSS_EMBERS = Array.from({ length: 14 }, (_, idx) => ({
  left: `${6 + idx * 6.8}%`,
  delay: `${(idx % 5) * 0.2}s`,
  size: 7 + (idx % 3) * 4
}));

export function WinnerFinaleOverlay({
  mode,
  victoryTitle,
  winnerName,
  winnerColor,
  winnerTeam,
  winningTeamNames,
  isSelfWinner,
  isDraw,
  isBossWin,
  turnNumber,
  mvpName,
  onContinue
}: WinnerFinaleOverlayProps) {
  const stageClass = isDraw
    ? "is-draw"
    : isBossWin
      ? "is-boss"
      : isSelfWinner
        ? "is-victory"
        : "is-rival";

  const kicker = isDraw
    ? "✦ EMPATE DIVINO ✦"
    : isBossWin
      ? "✦ REINADO DO CAOS ✦"
      : mode === "boss"
        ? "✦ VITÓRIA DA RAID ✦"
        : mode === "teams"
          ? winnerTeam === "blue"
            ? "✦ VITÓRIA DA EQUIPE AZUL ✦"
            : "✦ VITÓRIA DA EQUIPE VERMELHA ✦"
          : "✦ CAMPEÃO DO GOD FIELD ✦";

  return (
    <div
      className={`gf-winner-stage ${stageClass}`}
      aria-live="polite"
      onClick={onContinue}
    >
      <div className="gf-winner-backdrop" aria-hidden="true" />

      {/* Rotating 16-ray celestial sunburst */}
      <svg className="gf-winner-sunburst" viewBox="0 0 600 600" aria-hidden="true">
        <g transform="translate(300 300)">
          {Array.from({ length: 16 }, (_, idx) => (
            <polygon
              key={idx}
              points="0,0 -22,-310 22,-310"
              fill="currentColor"
              opacity={idx % 2 === 0 ? 0.24 : 0.11}
              transform={`rotate(${idx * 22.5})`}
            />
          ))}
        </g>
      </svg>

      {/* Confetti celebration for Victory / Rival Champion */}
      {(isSelfWinner || (!isBossWin && !isDraw)) && (
        <div className="gf-winner-confetti" aria-hidden="true">
          {CONFETTI_PIECES.map((c, i) => (
            <span
              key={i}
              style={{
                left: c.left,
                width: c.width,
                height: c.height,
                background: c.color,
                animationDelay: c.delay,
                animationDuration: c.duration,
                ["--gf-spin" as string]: c.rotate
              }}
            />
          ))}
        </div>
      )}

      {/* Boss victory embers */}
      {isBossWin && (
        <div className="gf-devil-embers" aria-hidden="true">
          {BOSS_EMBERS.map((e, i) => (
            <span
              key={i}
              style={{
                left: e.left,
                width: e.size,
                height: e.size,
                animationDelay: e.delay
              }}
            />
          ))}
        </div>
      )}

      {/* Animated Coronation Crest */}
      <div className="gf-winner-crest" aria-hidden="true">
        {isDraw ? (
          <svg viewBox="0 0 220 170" width="190" height="148">
            <g stroke="#334155" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M46 132 L166 28 L178 40 L58 144 Z" fill="#e2e8f0" />
              <path d="M174 132 L54 28 L42 40 L162 144 Z" fill="#cbd5e1" />
              <circle cx="110" cy="86" r="22" fill="#f8fafc" />
            </g>
            <circle cx="110" cy="86" r="10" fill="#94a3b8" />
          </svg>
        ) : isBossWin ? (
          <svg viewBox="0 0 240 170" width="210" height="150">
            <defs>
              <linearGradient id="gf_boss_crown" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="45%" stopColor="#dc2626" />
                <stop offset="100%" stopColor="#450a0a" />
              </linearGradient>
            </defs>
            <path
              d="M28 134 L42 44 L88 86 L120 22 L152 86 L198 44 L212 134 Z"
              fill="url(#gf_boss_crown)"
              stroke="#fef08a"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            <rect x="26" y="132" width="188" height="22" rx="8" fill="#7f1d1d" stroke="#fde047" strokeWidth="4" />
            <circle cx="120" cy="108" r="13" fill="#e879f9" stroke="#fef08a" strokeWidth="3" />
            <circle cx="72" cy="112" r="8" fill="#f43f5e" stroke="#fef08a" strokeWidth="2.5" />
            <circle cx="168" cy="112" r="8" fill="#f43f5e" stroke="#fef08a" strokeWidth="2.5" />
          </svg>
        ) : (
          <svg viewBox="0 0 240 180" width="216" height="162">
            <defs>
              <linearGradient id="gf_win_gold" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#fff9c4" />
                <stop offset="40%" stopColor="#facc15" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
            </defs>
            {/* Radiant sun ring */}
            <circle cx="120" cy="96" r="76" fill="rgba(254, 240, 138, 0.28)" stroke="#fef08a" strokeWidth="3" strokeDasharray="10 8" />
            {/* Crown */}
            <path
              d="M52 72 L64 26 L94 52 L120 14 L146 52 L176 26 L188 72 Z"
              fill="url(#gf_win_gold)"
              stroke="#78350f"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            {/* Trophy chalice */}
            <path
              d="M72 78 H168 V102 C168 130 148 148 120 148 C92 148 72 130 72 102 Z"
              fill="url(#gf_win_gold)"
              stroke="#78350f"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <path d="M72 88 H52 C52 114 62 126 76 126" fill="none" stroke="#f59e0b" strokeWidth="7" strokeLinecap="round" />
            <path d="M168 88 H188 C188 114 178 126 164 126" fill="none" stroke="#f59e0b" strokeWidth="7" strokeLinecap="round" />
            <rect x="108" y="146" width="24" height="14" fill="#d97706" stroke="#78350f" strokeWidth="3" />
            <rect x="88" y="158" width="64" height="14" rx="5" fill="#92400e" stroke="#451a03" strokeWidth="3" />
            {/* Emerald jewel */}
            <polygon points="120,96 130,110 120,124 110,110" fill="#10b981" stroke="#fef08a" strokeWidth="2.5" />
          </svg>
        )}
      </div>

      {/* Coronation Banner */}
      <div className="gf-winner-banner" onClick={(e) => e.stopPropagation()}>
        <div className="gf-winner-kicker">{kicker}</div>
        <h2 className="gf-winner-title">{victoryTitle}</h2>

        {!isDraw && (winningTeamNames.length > 0 || winnerName) && (
          <div className="gf-winner-names">
            {winningTeamNames.length > 0 ? (
              winningTeamNames.map((n) => (
                <span key={n} className="gf-winner-chip">
                  👑 {n}
                </span>
              ))
            ) : (
              <span className="gf-winner-chip" style={{ borderColor: winnerColor }}>
                👑 {winnerName}
              </span>
            )}
          </div>
        )}

        <div className="gf-winner-meta">
          <span>Encerrada em G.F.{turnNumber}</span>
          {mvpName && <span className="gf-mvp-badge">★ MVP: {mvpName}</span>}
        </div>

        <button type="button" className="gf-winner-cta" onClick={onContinue}>
          Ver Estatísticas ▸
        </button>
      </div>
    </div>
  );
}
