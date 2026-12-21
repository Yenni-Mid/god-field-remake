import { useEffect, useId, useState } from "react";
import type { CardDefinition, Element } from "../../engine/types";
import { getCardArtKey, getPaintedCardVisual, type CardArtKey } from "../art/cardArtMap";
import { renderExpansionSvgArt } from "./ExpansionSvgArt";

const BRIGHT_BG: Record<Element, { c1: string; c2: string; accent: string }> = {
  none: { c1: "#f3f6fa", c2: "#8fa8c2", accent: "#475569" },
  fire: { c1: "#ffdd77", c2: "#e84a20", accent: "#991b1b" },
  water: { c1: "#f0fbff", c2: "#3aa0e8", accent: "#1d4ed8" },
  wood: { c1: "#e6ffd4", c2: "#4ca83e", accent: "#14532d" },
  earth: { c1: "#f5dec0", c2: "#b07638", accent: "#5c3415" },
  light: { c1: "#fffbe6", c2: "#f5b8c8", accent: "#ca8a04" },
  dark: { c1: "#d8b4fe", c2: "#4c1d95", accent: "#2e1065" }
};

function renderOfficialCardArt(cardId: string, uid: string) {
  switch (cardId) {
    /* ============ TRADE (3) ============ */
    case "off_trade_exchange":
      return (
        <g>
          <rect width="80" height="80" fill="#cbb636" />
          <rect x="8" y="8" width="64" height="64" fill="#f6f4b8" />
          <rect x="13" y="13" width="23" height="21" fill="#cbb636" />
          <rect x="40" y="13" width="27" height="12" fill="#cbb636" />
          <rect x="40" y="29" width="27" height="12" fill="#cbb636" />
          <rect x="13" y="38" width="23" height="29" fill="#cbb636" />
          <rect x="40" y="45" width="27" height="22" fill="#cbb636" />
        </g>
      );
    case "off_trade_sell":
      return (
        <g>
          <rect width="80" height="80" fill="#2288bb" />
          <rect x="8" y="8" width="64" height="64" fill="#c7dcf7" />
          <rect x="14" y="33" width="31" height="14" fill="#e8f3ff" stroke="#1e6ba8" strokeWidth="3" />
          <path d="M50 40H65M59 33L66 40L59 47" stroke="#1e6ba8" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case "off_trade_buy":
      return (
        <g>
          <rect width="80" height="80" fill="#e588aa" />
          <rect x="8" y="8" width="64" height="64" fill="#ffd9e6" />
          <rect x="13" y="14" width="23" height="19" fill="#f8b3cc" stroke="#d86894" strokeWidth="2.5" />
          <rect x="13" y="47" width="23" height="19" fill="#f8b3cc" stroke="#d86894" strokeWidth="2.5" />
          <rect x="40" y="29" width="27" height="22" fill="#fff0f6" stroke="#d86894" strokeWidth="2.5" />
        </g>
      );

    /* ============ WEAPONS (20) ============ */
    case "off_clava_bronze":
      return (
        <g>
          <rect width="80" height="80" fill="#d4eb6e" />
          <path d="M0 20H80M0 40H80M0 60H80M20 0V80M40 0V80M60 0V80" stroke="#a6c43b" strokeWidth="1" opacity="0.6" />
          <circle cx="40" cy="40" r="34" fill="#f5fa9b" opacity="0.55" />
          <path d="M16 64L42 38" stroke="#6d3a1a" strokeWidth="8" strokeLinecap="round" />
          <path d="M16 64L42 38" stroke="#9e5a2b" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="52" cy="27" rx="14" ry="18" transform="rotate(45 52 27)" fill={`url(#brz_${uid})`} stroke="#4f270e" strokeWidth="2.2" />
          <polygon points="58,10 62,18 53,16" fill="#fde68a" stroke="#78350f" strokeWidth="1.2" />
          <polygon points="70,22 62,25 64,17" fill="#fde68a" stroke="#78350f" strokeWidth="1.2" />
          <polygon points="44,14 48,22 39,20" fill="#fde68a" stroke="#78350f" strokeWidth="1.2" />
          <polygon points="65,36 57,38 60,30" fill="#fde68a" stroke="#78350f" strokeWidth="1.2" />
          <circle cx="15" cy="65" r="4.5" fill="#1e6091" stroke="#0c2d48" strokeWidth="1.6" />
        </g>
      );
    case "off_espada_ferro":
      return (
        <g>
          <rect width="80" height="80" fill="#c7d8e8" />
          <radialGradient id={`ef_${uid}`} cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#7596b8" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#ef_${uid})`} />
          <path d="M6 74L74 6M22 0L80 58M0 22L58 80" stroke="#ffffff" strokeWidth="1.5" opacity="0.35" />
          <path d="M22 54L60 12L68 10L64 20L28 60Z" fill={`url(#stl_${uid})`} stroke="#1e293b" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M27 54L61 15" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
          <path d="M16 44L36 64" stroke="#2563eb" strokeWidth="7" strokeLinecap="round" />
          <path d="M16 44L36 64" stroke="#93c5fd" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 68L24 56" stroke="#1e3a8a" strokeWidth="6" strokeLinecap="round" />
          <circle cx="11" cy="69" r="4" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.5" />
        </g>
      );
    case "off_espada_aco":
      return (
        <g>
          <radialGradient id={`ea_${uid}`} cx="45%" cy="40%" r="65%">
            <stop offset="0%" stopColor="#f5f3ff" />
            <stop offset="55%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#334155" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#ea_${uid})`} />
          <path d="M0 16L80 64M0 64L80 16" stroke="#e2e8f0" strokeWidth="1.5" opacity="0.28" />
          <path d="M24 50L58 10L70 8L68 22L32 58Z" fill={`url(#stl_${uid})`} stroke="#0f172a" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M30 48L62 14" stroke="#38bdf8" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M14 40L38 64" stroke="#b91c1c" strokeWidth="7.5" strokeLinecap="round" />
          <path d="M17 43L35 61" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M10 68L24 54" stroke="#450a0a" strokeWidth="7" strokeLinecap="round" />
          <circle cx="9" cy="69" r="5" fill="#facc15" stroke="#713f12" strokeWidth="1.6" />
        </g>
      );
    case "off_arco_caca":
      return (
        <g>
          <rect width="80" height="80" fill="#f5ebba" />
          <path d="M0 14H80M0 30H80M0 46H80M0 62H80" stroke="#e0cfa0" strokeWidth="1.5" />
          <path d="M14 10C60 12 60 68 14 70" fill="none" stroke="#15803d" strokeWidth="8.5" strokeLinecap="round" />
          <path d="M14 10C60 12 60 68 14 70" fill="none" stroke="#4ade80" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M16 12L16 68" stroke="#334155" strokeWidth="1.8" />
          <path d="M6 40H68" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M72 40L57 32L61 40L57 48Z" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.8" />
          <path d="M10 40L4 34M10 40L4 46M16 40L10 34M16 40L10 46" stroke="#dc2626" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    case "off_machado_ogro":
      return (
        <g>
          <rect width="80" height="80" fill="#7c98ad" />
          <path d="M0 0H80V80H0Z" fill="#475569" opacity="0.28" />
          <circle cx="40" cy="40" r="32" fill="#dbeafe" opacity="0.32" />
          <path d="M14 70L60 14" stroke="#4b2c1a" strokeWidth="7" strokeLinecap="round" />
          <path d="M32 10C48 6 68 16 74 36C60 40 50 36 42 28C32 34 22 30 18 18Z" fill={`url(#drk_${uid})`} stroke="#0f172a" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M70 34C56 38 48 34 40 26" stroke="#f8fafc" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M16 28C10 42 18 54 32 54C30 42 32 36 38 30C28 24 22 24 16 28Z" fill={`url(#drk_${uid})`} stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="47" cy="24" r="4.5" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.2" />
        </g>
      );
    case "off_lamina_vampirica":
      return (
        <g>
          <radialGradient id={`lv_${uid}`} cx="50%" cy="40%" r="65%">
            <stop offset="0%" stopColor="#6b1128" />
            <stop offset="100%" stopColor="#0f0714" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#lv_${uid})`} />
          <path d="M20 56L56 12L66 14L62 28L28 64Z" fill="#991b1b" stroke="#fecaca" strokeWidth="2" strokeLinejoin="round" />
          <path d="M26 56L60 18" stroke="#ffffff" strokeWidth="2" opacity="0.8" />
          <path d="M12 42C20 40 26 48 36 66C24 62 18 54 12 42Z" fill="#1f2937" stroke="#eab308" strokeWidth="2" />
          <path d="M12 68L22 58" stroke="#450a0a" strokeWidth="6" strokeLinecap="round" />
          <path d="M58 44C58 51 67 57 62 65C57 71 49 65 53 57Z" fill="#ef4444" stroke="#fecaca" strokeWidth="1.2" />
          <path d="M40 58C40 62 45 66 42 71C39 74 35 71 37 66Z" fill="#dc2626" />
        </g>
      );
    case "off_adaga_frio":
      return (
        <g>
          <radialGradient id={`af_${uid}`} cx="45%" cy="45%" r="60%">
            <stop offset="0%" stopColor="#f0f9ff" />
            <stop offset="60%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0c4a6e" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#af_${uid})`} />
          <path d="M18 58L58 14L64 26L28 64Z" fill="#e0f2fe" stroke="#0369a1" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M24 58L58 20" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M14 48L32 66" stroke="#1e40af" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M10 68L20 58" stroke="#0f172a" strokeWidth="5" strokeLinecap="round" />
          <path d="M62 34L66 46M56 40H72M20 18V28M15 23H25" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case "off_chuva_flechas":
      return (
        <g>
          <linearGradient id={`cf_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0f766e" />
            <stop offset="55%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#fef08a" />
          </linearGradient>
          <rect width="80" height="80" fill={`url(#cf_${uid})`} />
          {[
            [12, 16, 46, 50],
            [32, 8, 66, 42],
            [6, 36, 40, 70],
            [40, 26, 72, 58],
            [24, 34, 56, 66]
          ].map(([x1, y1, x2, y2], idx) => (
            <g key={idx}>
              <path d={`M${x1} ${y1}L${x2} ${y2}`} stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" />
              <path d={`M${x1} ${y1}L${x2} ${y2}`} stroke="#1e293b" strokeWidth="1.2" strokeLinecap="round" />
              <polygon points={`${x2 + 4},${y2 + 4} ${x2 - 5},${y2 + 2} ${x2 + 2},${y2 - 5}`} fill="#e2e8f0" stroke="#0f172a" strokeWidth="1" />
            </g>
          ))}
        </g>
      );
    case "off_plus_pedra":
      return (
        <g>
          <radialGradient id={`pp_${uid}`} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#475569" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#pp_${uid})`} />
          <circle cx="40" cy="40" r="24" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeDasharray="6 5" opacity="0.7" />
          <polygon points="34,18 54,22 62,40 48,60 26,56 18,36" fill="#94a3b8" stroke="#1e293b" strokeWidth="2.4" />
          <polygon points="34,18 54,22 44,40 24,36" fill="#cbd5e1" />
          <path d="M58 14V26M52 20H64" stroke="#fef08a" strokeWidth="4" strokeLinecap="round" />
          <path d="M58 14V26M52 20H64" stroke="#713f12" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );
    case "off_plus_pena":
      return (
        <g>
          <linearGradient id={`pn_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e0f2fe" />
            <stop offset="100%" stopColor="#f8fafc" />
          </linearGradient>
          <rect width="80" height="80" fill={`url(#pn_${uid})`} />
          <path d="M64 12C34 10 18 32 16 66C36 62 56 44 64 12Z" fill="#1e293b" stroke="#020617" strokeWidth="1.8" />
          <path d="M62 14C42 18 28 34 18 62" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M36 30L46 28M30 42L42 40M48 22L54 22" stroke="#94a3b8" strokeWidth="1.6" />
          <path d="M18 14V28M11 21H25" stroke="#eab308" strokeWidth="4.2" strokeLinecap="round" />
        </g>
      );
    case "off_plus_brasa":
      return (
        <g>
          <radialGradient id={`pb_${uid}`} cx="50%" cy="55%" r="58%">
            <stop offset="0%" stopColor="#fff7ad" />
            <stop offset="50%" stopColor="#ff6a00" />
            <stop offset="100%" stopColor="#7c0a02" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#pb_${uid})`} />
          <path d="M40 12C24 28 16 40 24 58C30 70 50 70 56 58C64 42 54 28 40 12Z" fill="#ff3b00" stroke="#7f1d1d" strokeWidth="2" />
          <path d="M40 26C32 36 28 44 33 54C36 60 44 60 47 54C52 44 48 36 40 26Z" fill="#fef08a" />
          <circle cx="24" cy="22" r="3" fill="#fff7ed" />
          <circle cx="60" cy="26" r="2.5" fill="#fde047" />
        </g>
      );
    case "off_plus_gota":
      return (
        <g>
          <radialGradient id={`pg_${uid}`} cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#e0f2fe" />
            <stop offset="55%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#pg_${uid})`} />
          <path d="M40 10C22 36 16 46 16 54A24 24 0 0 0 64 54C64 46 58 36 40 10Z" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="2.5" />
          <ellipse cx="32" cy="48" rx="6" ry="11" transform="rotate(-18 32 48)" fill="#ffffff" opacity="0.72" />
        </g>
      );
    case "off_plus_espinho":
      return (
        <g>
          <radialGradient id={`pe_${uid}`} cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#dcfce7" />
            <stop offset="100%" stopColor="#15803d" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#pe_${uid})`} />
          <path d="M10 66C24 20 56 64 70 14" fill="none" stroke="#14532d" strokeWidth="8" strokeLinecap="round" />
          <path d="M10 66C24 20 56 64 70 14" fill="none" stroke="#4ade80" strokeWidth="3" strokeLinecap="round" />
          <polygon points="26,34 18,24 31,28" fill="#fef08a" stroke="#14532d" strokeWidth="1.2" />
          <polygon points="44,44 52,58 39,50" fill="#fef08a" stroke="#14532d" strokeWidth="1.2" />
          <polygon points="56,28 66,38 52,36" fill="#fef08a" stroke="#14532d" strokeWidth="1.2" />
        </g>
      );
    case "off_plus_seixo":
      return (
        <g>
          <radialGradient id={`ps_${uid}`} cx="45%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#fef3c7" />
            <stop offset="100%" stopColor="#78350f" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#ps_${uid})`} />
          <polygon points="40,12 66,34 54,66 24,64 14,34" fill="#d97706" stroke="#451a03" strokeWidth="2.4" />
          <polygon points="40,12 66,34 40,42 14,34" fill="#fde68a" opacity="0.8" />
          <polygon points="40,42 54,66 24,64" fill="#b45309" opacity="0.9" />
        </g>
      );
    case "off_espada_fogo":
      return (
        <g>
          <radialGradient id={`efo_${uid}`} cx="50%" cy="50%" r="62%">
            <stop offset="0%" stopColor="#fff099" />
            <stop offset="55%" stopColor="#ff4500" />
            <stop offset="100%" stopColor="#580800" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#efo_${uid})`} />
          <path d="M40 8C22 28 16 42 22 56C30 70 52 70 58 54C64 40 52 24 40 8Z" fill="#ff7300" opacity="0.7" />
          <path d="M22 58L60 14L66 18L30 62Z" fill="#fff7ed" stroke="#9a3412" strokeWidth="2" />
          <path d="M16 46L34 64" stroke="#facc15" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M10 68L22 56" stroke="#7f1d1d" strokeWidth="5.5" strokeLinecap="round" />
          <circle cx="56" cy="52" r="3" fill="#fef08a" />
        </g>
      );
    case "off_tridente_agua":
      return (
        <g>
          <linearGradient id={`ta_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0284c7" />
            <stop offset="55%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0c4a6e" />
          </linearGradient>
          <rect width="80" height="80" fill={`url(#ta_${uid})`} />
          <path d="M0 64C18 52 30 70 46 60C62 50 70 62 80 56V80H0Z" fill="#e0f2fe" opacity="0.82" />
          <path d="M40 72V18" stroke="#fef08a" strokeWidth="5" strokeLinecap="round" />
          <path d="M20 20V32C20 42 30 46 40 46C50 46 60 42 60 32V20" fill="none" stroke="#1e3a8a" strokeWidth="7" strokeLinecap="round" />
          <path d="M20 20V32C20 42 30 46 40 46C50 46 60 42 60 32V20" fill="none" stroke="#bae6fd" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M40 6L33 22H47Z" fill="#ffffff" stroke="#0369a1" strokeWidth="1.8" />
          <path d="M20 10L15 24H25ZM60 10L55 24H65Z" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.6" />
        </g>
      );
    case "off_cajado_madeira":
      return (
        <g>
          <radialGradient id={`cm_${uid}`} cx="50%" cy="40%" r="62%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="55%" stopColor="#86efac" />
            <stop offset="100%" stopColor="#166534" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#cm_${uid})`} />
          <path d="M18 72C26 52 38 36 52 14" stroke="#78350f" strokeWidth="7" strokeLinecap="round" />
          <path d="M18 72C26 52 38 36 52 14" stroke="#b45309" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M48 16C64 8 74 18 68 30C62 38 50 34 44 26Z" fill="#22c55e" stroke="#052e16" strokeWidth="2" />
          <path d="M26 50C12 44 10 28 24 24C34 26 36 38 26 50Z" fill="#4ade80" stroke="#052e16" strokeWidth="2" />
          <circle cx="52" cy="18" r="7.5" fill="#fef08a" stroke="#ca8a04" strokeWidth="2" />
          <circle cx="52" cy="18" r="3" fill="#ffffff" />
        </g>
      );
    case "off_martelo_terra":
      return (
        <g>
          <linearGradient id={`mt_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>
          <rect width="80" height="80" fill={`url(#mt_${uid})`} />
          <path d="M8 74L22 58L32 68L48 56L62 68L74 58V80H8Z" fill="#451a03" opacity="0.6" />
          <path d="M40 70V32" stroke="#5c3415" strokeWidth="7.5" strokeLinecap="round" />
          <rect x="12" y="12" width="56" height="28" rx="5" fill="#8b5e34" stroke="#3b200d" strokeWidth="2.8" />
          <path d="M20 18L30 28L22 34M60 18L50 28L58 34" stroke="#fde047" strokeWidth="2.2" fill="none" />
          <circle cx="40" cy="26" r="5" fill="#fef08a" stroke="#78350f" strokeWidth="1.5" />
        </g>
      );
    case "off_espada_luz":
      return (
        <g>
          <radialGradient id={`el_${uid}`} cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#fbcfe8" />
            <stop offset="100%" stopColor="#f472b6" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#el_${uid})`} />
          <path d="M10 38C22 24 34 28 38 42C24 46 14 44 10 38Z" fill="#ffffff" stroke="#fde68a" strokeWidth="1.6" />
          <path d="M70 38C58 24 46 28 42 42C56 46 66 44 70 38Z" fill="#ffffff" stroke="#fde68a" strokeWidth="1.6" />
          <path d="M14 14L62 62L52 68L10 20Z" fill="#fef08a" stroke="#ca8a04" strokeWidth="2" strokeLinejoin="round" />
          <path d="M14 14L56 64" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M46 64L66 44" stroke="#dc2626" strokeWidth="7" strokeLinecap="round" />
          <path d="M56 56L70 70" stroke="#991b1b" strokeWidth="7" strokeLinecap="round" />
          <circle cx="70" cy="70" r="3.5" fill="#fde047" />
        </g>
      );
    case "off_foice_trevas":
      return (
        <g>
          <radialGradient id={`ft_${uid}`} cx="60%" cy="35%" r="68%">
            <stop offset="0%" stopColor="#6b21a8" />
            <stop offset="60%" stopColor="#1e1b4b" />
            <stop offset="100%" stopColor="#05030a" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#ft_${uid})`} />
          <circle cx="52" cy="30" r="19" fill="#fef9c3" />
          <circle cx="45" cy="27" r="17" fill="#2e1065" />
          <path d="M18 74L54 14" stroke="#475569" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M54 14C28 8 10 22 8 44C24 28 38 26 52 26Z" fill="#0f172a" stroke="#e9d5ff" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="22" cy="60" r="2" fill="#d8b4fe" />
          <circle cx="66" cy="56" r="1.8" fill="#ffffff" />
        </g>
      );

    /* ============ ARMORS (14) ============ */
    case "off_escudo_couro":
      return (
        <g>
          <radialGradient id={`ec_${uid}`} cx="50%" cy="48%" r="62%">
            <stop offset="0%" stopColor="#d6a97c" />
            <stop offset="100%" stopColor="#5c381f" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#ec_${uid})`} />
          <circle cx="40" cy="40" r="28" fill="none" stroke="#3b2210" strokeWidth="1.2" opacity="0.4" />
          <path d="M18 46C18 22 28 16 40 16C52 16 62 22 62 46L66 54C52 60 28 60 14 54Z" fill="#7c4223" stroke="#2d1508" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M18 48C32 42 48 42 62 48" stroke="#43200c" strokeWidth="4" fill="none" />
          <path d="M26 24C34 20 44 20 52 24" stroke="#b8764a" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.7" />
        </g>
      );
    case "off_armadura_ferro":
      return (
        <g>
          <rect width="80" height="80" fill="#e11d74" />
          <path d="M0 20L20 0L40 20L60 0L80 20L60 40L80 60L60 80L40 60L20 80L0 60L20 40Z" fill="#f472b6" opacity="0.4" />
          <path d="M18 44C18 20 28 12 40 12C52 12 62 20 62 44L58 64L40 70L22 64Z" fill={`url(#stl_${uid})`} stroke="#1e293b" strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="40" cy="34" r="10" fill="#e2e8f0" stroke="#1e293b" strokeWidth="2" />
          <circle cx="40" cy="34" r="4" fill="#334155" />
          <path d="M24 44L32 54H48L56 44" fill="#334155" />
          <path d="M10 34L20 30L18 48Z" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.8" />
          <path d="M70 34L60 30L62 48Z" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.8" />
        </g>
      );
    case "off_armadura_aco":
      return (
        <g>
          <rect width="80" height="80" fill="#cbd5e1" />
          <path d="M0 26H80M0 52H80M26 0V80M52 0V80" stroke="#94a3b8" strokeWidth="1.5" opacity="0.55" />
          <path d="M16 18L30 12H50L64 18L70 36L56 40L52 68H28L24 40L10 36Z" fill={`url(#stl_${uid})`} stroke="#1e3a5f" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M22 24L40 46L58 24" fill="none" stroke="#0284c7" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M40 46V64" stroke="#0284c7" strokeWidth="3.5" />
          <circle cx="18" cy="28" r="7" fill="#93c5fd" stroke="#1e3a5f" strokeWidth="2" />
          <circle cx="62" cy="28" r="7" fill="#93c5fd" stroke="#1e3a5f" strokeWidth="2" />
        </g>
      );
    case "off_escudo_ceu":
      return (
        <g>
          <radialGradient id={`ceu_${uid}`} cx="50%" cy="22%" r="72%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="45%" stopColor="#a3e635" />
            <stop offset="100%" stopColor="#3f6212" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#ceu_${uid})`} />
          <path d="M10 22L28 12L40 20L52 12L70 22L72 44L56 42L52 68H28L24 42L8 44Z" fill="#ecfccb" stroke="#365314" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M24 22L40 36L56 22" fill="none" stroke="#65a30d" strokeWidth="3.5" />
          <path d="M40 36V66M32 50H48" stroke="#65a30d" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case "off_manto_fogo":
      return (
        <g>
          <radialGradient id={`mf_${uid}`} cx="50%" cy="40%" r="65%">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="60%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#450a0a" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#mf_${uid})`} />
          <path d="M26 16H54L68 68H12Z" fill="#b91c1c" stroke="#fef08a" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M32 16L40 34L48 16" fill="#fef08a" />
          <path d="M40 36C32 46 32 56 40 62C48 56 48 46 40 36Z" fill="#fb923c" stroke="#fff7ed" strokeWidth="1.5" />
        </g>
      );
    case "off_manto_agua":
      return (
        <g>
          <radialGradient id={`ma_${uid}`} cx="50%" cy="40%" r="65%">
            <stop offset="0%" stopColor="#e0f2fe" />
            <stop offset="55%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#ma_${uid})`} />
          <path d="M26 16H54L68 68H12Z" fill="#0369a1" stroke="#bae6fd" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M22 52C32 44 48 60 58 50" fill="none" stroke="#e0f2fe" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M32 16L40 32L48 16" fill="#bae6fd" />
        </g>
      );
    case "off_escudo_madeira":
      return (
        <g>
          <rect width="80" height="80" fill="#a3d977" />
          <path d="M40 10L66 20V42C66 56 54 68 40 74C26 68 14 56 14 42V20Z" fill="#8b5a2b" stroke="#3e2712" strokeWidth="3" />
          <path d="M26 24V60M40 16V68M54 24V60" stroke="#5c3a1a" strokeWidth="1.8" />
          <path d="M48 26C32 26 26 38 30 54C46 54 52 42 48 26Z" fill="#4ade80" stroke="#14532d" strokeWidth="1.8" />
        </g>
      );
    case "off_escudo_pedra":
      return (
        <g>
          <rect width="80" height="80" fill="#b8a898" />
          <path d="M40 10L66 20V44C66 58 54 68 40 74C26 68 14 58 14 44V20Z" fill="#78716c" stroke="#292524" strokeWidth="3" />
          <path d="M40 18L58 26V44C58 54 48 62 40 66C32 62 22 54 22 44V26Z" fill="#a8a29e" stroke="#44403c" strokeWidth="1.8" />
          <path d="M28 34L40 42L52 34M40 24V60" stroke="#fef08a" strokeWidth="2.2" fill="none" opacity="0.7" />
        </g>
      );
    case "off_cortina_arco_iris":
      return (
        <g>
          <rect width="80" height="80" fill="#ffffff" />
          <path d="M4 76C4 28 20 10 40 10C60 10 76 28 76 76" fill="none" stroke="#ef4444" strokeWidth="7" />
          <path d="M11 76C11 33 24 17 40 17C56 17 69 33 69 76" fill="none" stroke="#f97316" strokeWidth="7" />
          <path d="M18 76C18 38 28 24 40 24C52 24 62 38 62 76" fill="none" stroke="#facc15" strokeWidth="7" />
          <path d="M25 76C25 44 32 31 40 31C48 31 55 44 55 76" fill="none" stroke="#22c55e" strokeWidth="7" />
          <path d="M32 76C32 50 36 38 40 38C44 38 48 50 48 76" fill="none" stroke="#3b82f6" strokeWidth="7" />
          <path d="M39 76C39 58 39 48 40 48C41 48 41 58 41 76" fill="none" stroke="#a855f7" strokeWidth="7" />
        </g>
      );
    case "off_escudo_espelhado":
      return (
        <g>
          <linearGradient id={`ee_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#dbeafe" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
          <rect width="80" height="80" fill={`url(#ee_${uid})`} />
          <ellipse cx="40" cy="36" rx="22" ry="26" fill="#93c5fd" stroke="#d4af37" strokeWidth="5.5" />
          <ellipse cx="40" cy="36" rx="15" ry="19" fill="#f0f9ff" />
          <path d="M28 24L44 46M38 18L52 36" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
          <path d="M40 62V75" stroke="#b45309" strokeWidth="7" strokeLinecap="round" />
        </g>
      );
    case "off_super_espelho":
      return (
        <g>
          <radialGradient id={`se_${uid}`} cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="60%" stopColor="#fef08a" />
            <stop offset="100%" stopColor="#a855f7" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#se_${uid})`} />
          <path d="M0 16L40 40L0 64" fill="none" stroke="#ef4444" strokeWidth="4" />
          <path d="M80 16L40 40L80 64" fill="none" stroke="#3b82f6" strokeWidth="4" />
          <path d="M0 40H80" stroke="#22c55e" strokeWidth="3" />
          <polygon points="40,6 68,40 40,74 12,40" fill="#e0f2fe" stroke="#b45309" strokeWidth="4" />
          <polygon points="40,16 58,40 40,64 22,40" fill="#ffffff" />
          <polygon points="40,26 50,40 40,54 30,40" fill="#fef08a" stroke="#f59e0b" strokeWidth="1.6" />
        </g>
      );
    case "off_anel_marte":
      return (
        <g>
          <radialGradient id={`am_${uid}`} cx="50%" cy="50%" r="65%">
            <stop offset="0%" stopColor="#fecaca" />
            <stop offset="55%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#450a0a" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#am_${uid})`} />
          <circle cx="40" cy="44" r="21" fill="none" stroke="#facc15" strokeWidth="7.5" />
          <circle cx="40" cy="44" r="21" fill="none" stroke="#fffbeb" strokeWidth="2" opacity="0.7" />
          <polygon points="40,10 54,26 40,36 26,26" fill="#ff2e43" stroke="#ffffff" strokeWidth="2" />
          <circle cx="36" cy="22" r="3" fill="#ffffff" />
        </g>
      );
    case "off_anel_plutao":
      return (
        <g>
          <radialGradient id={`ap_${uid}`} cx="50%" cy="50%" r="65%">
            <stop offset="0%" stopColor="#e9d5ff" />
            <stop offset="55%" stopColor="#6b21a8" />
            <stop offset="100%" stopColor="#140524" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#ap_${uid})`} />
          <circle cx="40" cy="44" r="21" fill="none" stroke="#cbd5e1" strokeWidth="7.5" />
          <polygon points="40,10 54,26 40,36 26,26" fill="#9333ea" stroke="#f3e8ff" strokeWidth="2" />
          <circle cx="36" cy="22" r="3" fill="#ffffff" />
        </g>
      );
    case "off_anel_venus":
      return (
        <g>
          <radialGradient id={`av_${uid}`} cx="50%" cy="45%" r="65%">
            <stop offset="0%" stopColor="#e0f2fe" />
            <stop offset="55%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#082f49" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#av_${uid})`} />
          <circle cx="40" cy="42" r="22" fill="none" stroke="#e0f2fe" strokeWidth="6.5" />
          <circle cx="40" cy="42" r="22" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
          <polygon points="30,48 44,58 34,68 20,58" fill="#0ea5e9" stroke="#ffffff" strokeWidth="2.2" />
          <circle cx="30" cy="57" r="3.5" fill="#ffffff" />
        </g>
      );

    /* ============ MIRACLES (8) ============ */
    case "off_milagre_chama":
      // Volcanic red cloud like <Smoke>
      return (
        <g>
          <rect width="80" height="80" fill="#7f1d1d" />
          <circle cx="24" cy="30" r="26" fill="#dc2626" opacity="0.85" />
          <circle cx="58" cy="26" r="28" fill="#b91c1c" opacity="0.9" />
          <circle cx="34" cy="58" r="28" fill="#ef4444" opacity="0.88" />
          <circle cx="60" cy="60" r="24" fill="#991b1b" />
          <circle cx="40" cy="42" r="16" fill="#fb923c" opacity="0.65" />
        </g>
      );
    case "off_milagre_onda":
      // Vivid sky + crashing white avalanche cloud like <Avalanche>
      return (
        <g>
          <linearGradient id={`on_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0369a1" />
            <stop offset="50%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>
          <rect width="80" height="80" fill={`url(#on_${uid})`} />
          <circle cx="64" cy="62" r="26" fill="#ffffff" />
          <circle cx="42" cy="66" r="22" fill="#f0f9ff" />
          <circle cx="68" cy="38" r="18" fill="#e0f2fe" />
          <path d="M12 66C24 44 46 34 68 18" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
        </g>
      );
    case "off_milagre_raio_luz":
      // Lightning bolt like <Thunder>
      return (
        <g>
          <linearGradient id={`rl_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#525224" />
            <stop offset="100%" stopColor="#14140a" />
          </linearGradient>
          <rect width="80" height="80" fill={`url(#rl_${uid})`} />
          <path d="M46 0L24 38H42L32 80L64 32H44Z" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" />
          <path d="M44 4L28 36H44L36 72L58 34H42Z" fill="#ffffff" />
        </g>
      );
    case "off_milagre_nevoa_trevas":
      return (
        <g>
          <rect width="80" height="80" fill="#1e0b36" />
          <circle cx="28" cy="32" r="24" fill="#6b21a8" opacity="0.8" />
          <circle cx="54" cy="50" r="26" fill="#4c1d95" opacity="0.85" />
          <circle cx="40" cy="40" r="14" fill="#090314" stroke="#d8b4fe" strokeWidth="2" />
          <circle cx="32" cy="56" r="2" fill="#e9d5ff" />
          <circle cx="62" cy="24" r="2.2" fill="#e9d5ff" />
        </g>
      );
    case "off_milagre_cura":
      return (
        <g>
          <linearGradient id={`mc_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fff7ed" />
            <stop offset="55%" stopColor="#86efac" />
            <stop offset="100%" stopColor="#16a34a" />
          </linearGradient>
          <rect width="80" height="80" fill={`url(#mc_${uid})`} />
          <circle cx="40" cy="40" r="28" fill="#ffffff" opacity="0.65" />
          <path d="M40 16V64M16 40H64" stroke="#15803d" strokeWidth="14" strokeLinecap="round" />
          <path d="M40 16V64M16 40H64" stroke="#fef08a" strokeWidth="6" strokeLinecap="round" />
        </g>
      );
    case "off_milagre_purificacao":
      return (
        <g>
          <radialGradient id={`mp_${uid}`} cx="50%" cy="60%" r="68%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="50%" stopColor="#7dd3fc" />
            <stop offset="100%" stopColor="#0284c7" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#mp_${uid})`} />
          <ellipse cx="40" cy="60" rx="28" ry="12" fill="#38bdf8" stroke="#ffffff" strokeWidth="2" />
          <path d="M32 60C32 36 22 24 14 28M48 60C48 36 58 24 66 28M40 60V12" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
          <circle cx="40" cy="14" r="5" fill="#fef08a" />
        </g>
      );
    case "off_milagre_clarao":
      return (
        <g>
          <rect width="80" height="80" fill="#fef08a" />
          <polygon points="40,0 48,28 80,0 52,36 80,40 52,44 80,80 48,52 40,80 32,52 0,80 28,44 0,40 28,36 0,0 32,28" fill="#ffffff" />
          <circle cx="40" cy="40" r="14" fill="#fffbeb" stroke="#eab308" strokeWidth="2" />
        </g>
      );
    case "off_milagre_silencio":
      return (
        <g>
          <radialGradient id={`ms_${uid}`} cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#e9d5ff" />
            <stop offset="55%" stopColor="#6b21a8" />
            <stop offset="100%" stopColor="#1e1b4b" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#ms_${uid})`} />
          <circle cx="40" cy="40" r="24" fill="none" stroke="#f3e8ff" strokeWidth="5.5" />
          <path d="M23 57L57 23" stroke="#f3e8ff" strokeWidth="5.5" strokeLinecap="round" />
        </g>
      );

    /* ============ SUNDRIES (8) ============ */
    case "off_pocao_cura":
      // Slender heart-dew bottle on pink-gold halo like Heart Dew
      return (
        <g>
          <radialGradient id={`pc_${uid}`} cx="50%" cy="35%" r="68%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="55%" stopColor="#fbcfe8" />
            <stop offset="100%" stopColor="#ec4899" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#pc_${uid})`} />
          <path d="M35 18H45V30L50 68C50 72 30 72 30 68L35 30Z" fill="#f8fafc" stroke="#475569" strokeWidth="2.2" />
          <path d="M32 50H48L50 67C50 70 30 70 30 67Z" fill="#f43f5e" />
          <circle cx="40" cy="22" r="7" fill="#fee2e2" stroke="#991b1b" strokeWidth="1.6" />
          <path d="M30 16L50 28" stroke="#991b1b" strokeWidth="2" />
        </g>
      );
    case "off_elixir_mana":
      return (
        <g>
          <radialGradient id={`em_${uid}`} cx="50%" cy="40%" r="62%">
            <stop offset="0%" stopColor="#e0f2fe" />
            <stop offset="100%" stopColor="#1e40af" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#em_${uid})`} />
          <rect x="31" y="10" width="18" height="9" rx="3" fill="#b45309" stroke="#451a03" strokeWidth="1.5" />
          <path d="M34 19V30L18 54C16 64 24 72 40 72C56 72 64 64 62 54L46 30V19" fill="#ffffff" stroke="#1e3a8a" strokeWidth="2.5" />
          <path d="M22 52C22 62 29 67 40 67C51 67 58 62 58 52L52 42H28Z" fill="#3b82f6" />
          <circle cx="32" cy="54" r="3.5" fill="#e0f2fe" />
          <circle cx="48" cy="48" r="2.2" fill="#e0f2fe" />
        </g>
      );
    case "off_saco_moedas":
      return (
        <g>
          <radialGradient id={`sm_${uid}`} cx="50%" cy="42%" r="62%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="100%" stopColor="#ca8a04" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#sm_${uid})`} />
          <path d="M28 18L40 24L52 18L48 28C62 34 66 52 60 66C54 74 26 74 20 66C14 52 18 34 32 28Z" fill="#facc15" stroke="#713f12" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M30 28H50" stroke="#dc2626" strokeWidth="3.5" strokeLinecap="round" />
          <text x="40" y="57" textAnchor="middle" fontSize="22" fontWeight="900" fill="#713f12">
            ¥
          </text>
        </g>
      );
    case "off_erva_medicinal":
      return (
        <g>
          <radialGradient id={`her_${uid}`} cx="50%" cy="45%" r="62%">
            <stop offset="0%" stopColor="#fefce8" />
            <stop offset="100%" stopColor="#86efac" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#her_${uid})`} />
          <path d="M40 68C38 46 30 30 14 14C34 16 46 30 42 50" fill="#22c55e" stroke="#14532d" strokeWidth="2.2" />
          <path d="M40 68C42 46 50 30 66 14C46 16 34 30 38 50" fill="#4ade80" stroke="#14532d" strokeWidth="2.2" />
          <path d="M40 68V22" stroke="#14532d" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="40" cy="18" r="6" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.8" />
        </g>
      );
    case "off_agua_benta":
      return (
        <g>
          <radialGradient id={`ab_${uid}`} cx="50%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#bae6fd" />
            <stop offset="100%" stopColor="#38bdf8" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#ab_${uid})`} />
          <path d="M22 22H58C58 44 48 52 40 52C32 52 22 44 22 22Z" fill="#f8fafc" stroke="#ca8a04" strokeWidth="2.8" />
          <path d="M40 52V66M28 68H52" stroke="#ca8a04" strokeWidth="5" strokeLinecap="round" />
          <path d="M40 12C35 20 35 24 40 28C45 24 45 20 40 12Z" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.4" />
        </g>
      );
    case "off_amuleto_guardiao":
      // Radiant golden horn like final_step_227.png
      return (
        <g>
          <radialGradient id={`ag_${uid}`} cx="50%" cy="12%" r="72%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="38%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#a16207" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#ag_${uid})`} />
          <path d="M16 58C18 40 34 34 66 12C50 42 42 58 26 68C18 70 14 66 16 58Z" fill="#facc15" stroke="#713f12" strokeWidth="2.4" strokeLinejoin="round" />
          <ellipse cx="22" cy="60" rx="8" ry="12" transform="rotate(-38 22 60)" fill="#a16207" stroke="#fef08a" strokeWidth="2" />
          <path d="M36 42L44 48M46 30L52 36" stroke="#713f12" strokeWidth="2" />
        </g>
      );
    case "off_fio_destino":
      return (
        <g>
          <radialGradient id={`fd_${uid}`} cx="50%" cy="50%" r="68%">
            <stop offset="0%" stopColor="#4c1d95" />
            <stop offset="100%" stopColor="#090314" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#fd_${uid})`} />
          <path d="M6 62C24 12 42 74 56 20C62 4 70 32 76 16" fill="none" stroke="#facc15" strokeWidth="4" strokeLinecap="round" />
          <path d="M6 22C28 68 48 10 74 58" fill="none" stroke="#fb7185" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="28" cy="36" r="5" fill="#ffffff" stroke="#ca8a04" strokeWidth="2" />
          <circle cx="56" cy="20" r="5" fill="#fef08a" stroke="#be123c" strokeWidth="2" />
        </g>
      );
    case "off_fruta_nevoa":
      // Soft rose/mist fruit like final_step_227 / step_148_shot_3
      return (
        <g>
          <radialGradient id={`fn_${uid}`} cx="50%" cy="28%" r="68%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="48%" stopColor="#f9a8d4" />
            <stop offset="100%" stopColor="#be185d" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#fn_${uid})`} />
          <circle cx="40" cy="46" r="22" fill="#fda4af" stroke="#881337" strokeWidth="2.2" />
          <path d="M24 44C32 36 48 36 56 44M26 54C34 46 46 46 54 54" stroke="#ffffff" strokeWidth="2.6" fill="none" opacity="0.82" />
          <path d="M40 24C44 16 50 14 54 18" stroke="#15803d" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        </g>
      );

    default:
      return null;
  }
}

function FallbackArchetype({
  artKey,
  uid,
  element
}: {
  artKey: CardArtKey;
  uid: string;
  element: Element;
}) {
  const bg = BRIGHT_BG[element];
  if (artKey === "trade_sell") return renderOfficialCardArt("off_trade_sell", uid);
  if (artKey === "trade_buy") return renderOfficialCardArt("off_trade_buy", uid);
  if (artKey === "trade_exchange") return renderOfficialCardArt("off_trade_exchange", uid);
  if (artKey === "sword") return renderOfficialCardArt("off_espada_ferro", uid);
  if (artKey === "axe") return renderOfficialCardArt("off_machado_ogro", uid);
  if (artKey === "bow") return renderOfficialCardArt("off_arco_caca", uid);
  if (artKey === "vampire") return renderOfficialCardArt("off_lamina_vampirica", uid);
  if (artKey === "dagger") return renderOfficialCardArt("off_adaga_frio", uid);
  if (artKey === "plus") return renderOfficialCardArt("off_plus_pedra", uid);
  if (artKey === "fire_blade") return renderOfficialCardArt("off_espada_fogo", uid);
  if (artKey === "water_trident") return renderOfficialCardArt("off_tridente_agua", uid);
  if (artKey === "wood_staff") return renderOfficialCardArt("off_cajado_madeira", uid);
  if (artKey === "earth_hammer") return renderOfficialCardArt("off_martelo_terra", uid);
  if (artKey === "light_blade") return renderOfficialCardArt("off_espada_luz", uid);
  if (artKey === "dark_scythe") return renderOfficialCardArt("off_foice_trevas", uid);
  if (artKey === "shield") return renderOfficialCardArt("off_armadura_aco", uid);
  if (artKey === "elemental_armor") {
    return (
      <g>
        <rect width="80" height="80" fill={bg.c2} />
        <path d="M20 18L40 10L60 18L68 36L56 42L52 68H28L24 42L12 36Z" fill={bg.c1} stroke={bg.accent} strokeWidth="2.8" strokeLinejoin="round" />
      </g>
    );
  }
  if (artKey === "rainbow_curtain") return renderOfficialCardArt("off_cortina_arco_iris", uid);
  if (artKey === "mirror") return renderOfficialCardArt("off_escudo_espelhado", uid);
  if (artKey === "super_mirror") return renderOfficialCardArt("off_super_espelho", uid);
  if (artKey === "ring") return renderOfficialCardArt("off_anel_marte", uid);
  if (artKey === "miracle_offensive") return renderOfficialCardArt("off_milagre_onda", uid);
  if (artKey === "miracle_heal") return renderOfficialCardArt("off_milagre_cura", uid);
  if (artKey === "miracle_curse") return renderOfficialCardArt("off_milagre_silencio", uid);
  if (artKey === "potion") return renderOfficialCardArt("off_pocao_cura", uid);
  if (artKey === "elixir") return renderOfficialCardArt("off_elixir_mana", uid);
  if (artKey === "coins") return renderOfficialCardArt("off_saco_moedas", uid);
  if (artKey === "herb") return renderOfficialCardArt("off_erva_medicinal", uid);
  if (artKey === "guardian_charm") return renderOfficialCardArt("off_amuleto_guardiao", uid);
  return renderOfficialCardArt("off_fio_destino", uid);
}

export function CardArtwork({ card }: { card: CardDefinition }) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const paintedVisual = getPaintedCardVisual(card);
  const customUrl = paintedVisual?.url ?? null;
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [customUrl]);

  if (customUrl && !imgFailed) {
    return (
      <img
        src={customUrl}
        alt={card.name}
        width={80}
        height={80}
        draggable={false}
        className="gf-card-img"
        style={paintedVisual?.filter ? { filter: paintedVisual.filter } : undefined}
        onError={() => setImgFailed(true)}
      />
    );
  }

  const artKey = getCardArtKey(card);
  const bg = BRIGHT_BG[card.element];
  const officialNode = renderOfficialCardArt(card.id, uid);
  const expansionSvgNode = officialNode ? null : renderExpansionSvgArt(card.id, uid);

  return (
    <svg viewBox="0 0 80 80" width="80" height="80" aria-hidden="true">
      <defs>
        <radialGradient id={`s_${uid}`} cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor={bg.c1} />
          <stop offset="100%" stopColor={bg.c2} />
        </radialGradient>
        <linearGradient id={`stl_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <linearGradient id={`brz_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f59e0b" />
          <stop offset="55%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
        <linearGradient id={`drk_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="50%" stopColor="#334155" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      {officialNode ?? expansionSvgNode ?? <FallbackArchetype artKey={artKey} uid={uid} element={card.element} />}
    </svg>
  );
}
