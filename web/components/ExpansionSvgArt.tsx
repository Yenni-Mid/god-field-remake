import type { ReactNode } from "react";

/**
 * 42 bespoke, multi-layered 80x80 illustrated SVG icons covering the
 * 10 expansion Miracles + 32 expansion Sundries so every single non-trade
 * card across the entire 357-card catalog has its own unique artwork.
 */
export const BESPOKE_SVG_CARD_IDS: ReadonlySet<string> = new Set([
  // 10 expansion Miracles
  "custom_mil_sono_profundo",
  "custom_mil_mordaca",
  "custom_mil_desarme",
  "custom_mil_dreno_alma",
  "custom_mil_epidemia",
  "custom_mil_pesadelo_aoe",
  "custom_mil_tributo_real",
  "custom_mil_dizimo",
  "custom_mil_espelho_vida",
  "custom_mil_eclipse_fate",
  // 32 expansion Sundries
  "custom_sun_maca",
  "custom_sun_pao",
  "custom_sun_mel",
  "custom_sun_torta",
  "custom_sun_nectar",
  "custom_sun_sopa",
  "custom_sun_cha",
  "custom_sun_banquete",
  "custom_sun_fruto_vida",
  "custom_sun_bandagem",
  "custom_sun_gota_azul",
  "custom_sun_frasco_azul",
  "custom_sun_orvalho_lua",
  "custom_sun_tonico",
  "custom_sun_essencia",
  "custom_sun_elixir_fogo",
  "custom_sun_bolsa_ouro",
  "custom_sun_lingote",
  "custom_sun_pergaminho",
  "custom_sun_cesta_itens",
  "custom_sun_taxa_sombra",
  "custom_sun_carta_mercen",
  "custom_sun_bomba_fumaca",
  "custom_sun_granada_luz",
  "custom_sun_po_sonifero",
  "custom_sun_selo_mudo",
  "custom_sun_frasco_gelo",
  "custom_sun_bateria_adr",
  "custom_sun_lotus_puro",
  "custom_sun_talism_guard",
  "custom_sun_dados_caos",
  "custom_sun_garra_ladino"
]);

export function renderExpansionSvgArt(cardId: string, uid: string): ReactNode | null {
  switch (cardId) {
    /* ============ 10 EXPANSION MIRACLES ============ */
    case "custom_mil_sono_profundo":
      return (
        <g>
          <radialGradient id={`xsp_${uid}`} cx="50%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#a7f3d0" />
            <stop offset="48%" stopColor="#0f766e" />
            <stop offset="100%" stopColor="#1e1b4b" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xsp_${uid})`} />
          <path d="M12 62C28 50 52 50 68 62C58 72 22 72 12 62Z" fill="#064e3b" opacity="0.55" />
          <path d="M36 14C20 18 14 34 22 50C30 62 46 66 58 58C44 60 32 50 30 36C29 26 32 18 36 14Z" fill="#fef08a" stroke="#713f12" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M48 22H57L48 31H57" fill="none" stroke="#fef9c3" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M58 10H64L58 16H64" fill="none" stroke="#a7f3d0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="52" cy="44" r="4" fill="#d9f99d" stroke="#14532d" strokeWidth="1.4" />
          <path d="M56 44V31L66 28V40" fill="none" stroke="#ecfccb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="62" cy="41" r="3.5" fill="#d9f99d" stroke="#14532d" strokeWidth="1.4" />
          <circle cx="16" cy="20" r="2" fill="#fef9c3" />
          <circle cx="24" cy="12" r="1.5" fill="#a7f3d0" />
        </g>
      );

    case "custom_mil_mordaca":
      return (
        <g>
          <radialGradient id={`xmo_${uid}`} cx="50%" cy="45%" r="68%">
            <stop offset="0%" stopColor="#d8b4fe" />
            <stop offset="48%" stopColor="#6b21a8" />
            <stop offset="100%" stopColor="#140524" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xmo_${uid})`} />
          <circle cx="40" cy="40" r="29" fill="none" stroke="#f5d0fe" strokeWidth="1.8" strokeDasharray="5 4" opacity="0.65" />
          <path d="M12 40L68 40" stroke="#94a3b8" strokeWidth="4.5" />
          <path d="M16 36L24 44M28 36L36 44M44 36L52 44M56 36L64 44" stroke="#334155" strokeWidth="2" />
          <path d="M27 36V26C27 16 53 16 53 26V36" fill="none" stroke="#e2e8f0" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M27 36V26C27 16 53 16 53 26V36" fill="none" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
          <rect x="21" y="34" width="38" height="30" rx="6" fill="#be123c" stroke="#4c0519" strokeWidth="2.4" />
          <rect x="26" y="38" width="28" height="22" rx="3" fill="#e11d48" />
          <circle cx="40" cy="46" r="5" fill="#fef08a" stroke="#713f12" strokeWidth="1.4" />
          <path d="M38 50L37 58H43L42 50Z" fill="#fef08a" stroke="#713f12" strokeWidth="1.2" />
          <path d="M18 18L22 22M62 18L58 22" stroke="#fde047" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );

    case "custom_mil_desarme":
      return (
        <g>
          <radialGradient id={`xde_${uid}`} cx="45%" cy="45%" r="68%">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="55%" stopColor="#7dd3fc" />
            <stop offset="100%" stopColor="#334155" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xde_${uid})`} />
          <path d="M10 56C22 36 52 38 66 20" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity="0.9" />
          <path d="M16 66C36 50 56 50 70 36" fill="none" stroke="#e0f2fe" strokeWidth="4" strokeLinecap="round" opacity="0.75" />
          <path d="M10 34C22 20 38 18 52 14" fill="none" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" opacity="0.85" />
          <g transform="rotate(-38 36 32)">
            <path d="M22 32L52 24L58 28L52 32L22 36Z" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
            <path d="M22 24V44" stroke="#b45309" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M10 34H22" stroke="#7c2d12" strokeWidth="4.5" strokeLinecap="round" />
          </g>
          <g transform="translate(46,44) rotate(24)">
            <path d="M0 0L16 3V13C16 19 8 24 8 24C8 24 0 19 0 13Z" fill="#d97706" stroke="#451a03" strokeWidth="2" />
            <path d="M8 4V20" stroke="#fef08a" strokeWidth="2" />
          </g>
          <path d="M14 20L24 22M60 12L68 18" stroke="#0f172a" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
        </g>
      );

    case "custom_mil_dreno_alma":
      return (
        <g>
          <radialGradient id={`xda_${uid}`} cx="50%" cy="50%" r="70%">
            <stop offset="0%" stopColor="#67e8f9" />
            <stop offset="40%" stopColor="#4338ca" />
            <stop offset="100%" stopColor="#090318" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xda_${uid})`} />
          <path d="M14 64C10 38 32 16 58 24C44 26 28 38 26 56Z" fill="#c4b5fd" stroke="#1e1b4b" strokeWidth="2" />
          <path d="M68 18C66 44 46 66 20 58C38 56 50 42 54 24Z" fill="#22d3ee" stroke="#083344" strokeWidth="2" />
          <circle cx="40" cy="40" r="14" fill="#0f172a" stroke="#a5f3fc" strokeWidth="2.8" />
          <circle cx="40" cy="40" r="8" fill="#818cf8" />
          <circle cx="37" cy="36" r="3" fill="#ffffff" />
          <circle cx="18" cy="24" r="3.5" fill="#67e8f9" />
          <circle cx="62" cy="56" r="3" fill="#f0abfc" />
        </g>
      );

    case "custom_mil_epidemia":
      return (
        <g>
          <radialGradient id={`xep_${uid}`} cx="50%" cy="50%" r="72%">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="48%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#0f766e" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xep_${uid})`} />
          <path d="M12 40A28 28 0 0 1 68 40" fill="none" stroke="#22c55e" strokeWidth="6" strokeLinecap="round" opacity="0.9" />
          <path d="M68 40A28 28 0 0 1 12 40" fill="none" stroke="#f97316" strokeWidth="6" strokeLinecap="round" opacity="0.9" />
          <path d="M22 40A18 18 0 1 1 58 40A18 18 0 1 1 22 40Z" fill="#3b0764" stroke="#fef08a" strokeWidth="2.4" />
          <path d="M32 35L40 27L48 35L44 48H36Z" fill="#fef08a" stroke="#713f12" strokeWidth="1.6" />
          <circle cx="16" cy="18" r="4" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="1.5" />
          <circle cx="64" cy="20" r="4" fill="#f43f5e" stroke="#4c0519" strokeWidth="1.5" />
          <circle cx="18" cy="64" r="3.5" fill="#fde047" stroke="#713f12" strokeWidth="1.4" />
          <circle cx="62" cy="62" r="4" fill="#4ade80" stroke="#14532d" strokeWidth="1.5" />
        </g>
      );

    case "custom_mil_pesadelo_aoe":
      return (
        <g>
          <radialGradient id={`xpe_${uid}`} cx="50%" cy="35%" r="72%">
            <stop offset="0%" stopColor="#65a30d" />
            <stop offset="52%" stopColor="#14532d" />
            <stop offset="100%" stopColor="#050814" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xpe_${uid})`} />
          <path d="M0 74L14 42L24 58L36 28L48 56L62 34L80 74Z" fill="#052e16" opacity="0.85" />
          <path d="M12 18C26 30 30 48 16 68M68 18C54 30 50 48 64 68" fill="none" stroke="#4d7c0f" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M16 40C28 32 52 32 64 40C52 54 28 54 16 40Z" fill="#1e1b4b" stroke="#bef264" strokeWidth="2.4" />
          <ellipse cx="40" cy="42" rx="9" ry="9" fill="#facc15" stroke="#713f12" strokeWidth="1.5" />
          <ellipse cx="40" cy="42" rx="2.6" ry="7.5" fill="#0f172a" />
          <circle cx="37" cy="39" r="2" fill="#ffffff" />
          <circle cx="20" cy="18" r="2.2" fill="#bef264" />
          <circle cx="60" cy="16" r="2.4" fill="#fde047" />
        </g>
      );

    case "custom_mil_tributo_real":
      return (
        <g>
          <radialGradient id={`xtr_${uid}`} cx="50%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="55%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#451a03" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xtr_${uid})`} />
          <path d="M14 34L22 14L34 26L40 10L46 26L58 14L66 34Z" fill="#facc15" stroke="#78350f" strokeWidth="2.4" strokeLinejoin="round" />
          <rect x="16" y="34" width="48" height="8" rx="2" fill="#eab308" stroke="#78350f" strokeWidth="2" />
          <circle cx="40" cy="38" r="3" fill="#dc2626" stroke="#fff" strokeWidth="1" />
          <circle cx="25" cy="38" r="2.4" fill="#0ea5e9" />
          <circle cx="55" cy="38" r="2.4" fill="#0ea5e9" />
          <circle cx="22" cy="60" r="9.5" fill="#fde047" stroke="#78350f" strokeWidth="2" />
          <circle cx="40" cy="63" r="10.5" fill="#facc15" stroke="#78350f" strokeWidth="2" />
          <circle cx="58" cy="59" r="9.5" fill="#fde047" stroke="#78350f" strokeWidth="2" />
          <text x="40" y="67.5" textAnchor="middle" fontSize="13" fontWeight="900" fill="#713f12">¥</text>
          <path d="M26 50L36 44M54 49L44 44" stroke="#fff7ed" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );

    case "custom_mil_dizimo":
      return (
        <g>
          <linearGradient id={`xdz_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="55%" stopColor="#b45309" />
            <stop offset="100%" stopColor="#451a03" />
          </linearGradient>
          <rect width="80" height="80" fill={`url(#xdz_${uid})`} />
          <rect x="37" y="12" width="6" height="46" rx="2" fill="#e2e8f0" stroke="#334155" strokeWidth="1.8" />
          <path d="M16 24H64" stroke="#fef08a" strokeWidth="5" strokeLinecap="round" />
          <path d="M16 24L10 42H26Z" fill="none" stroke="#451a03" strokeWidth="1.8" />
          <path d="M64 24L54 42H70Z" fill="none" stroke="#451a03" strokeWidth="1.8" />
          <path d="M8 42H28C28 50 18 52 18 52C18 52 8 50 8 42Z" fill="#facc15" stroke="#78350f" strokeWidth="2" />
          <path d="M52 42H72C72 50 62 52 62 52C62 52 52 50 52 42Z" fill="#facc15" stroke="#78350f" strokeWidth="2" />
          <ellipse cx="40" cy="64" rx="22" ry="7" fill="#d6d3d1" stroke="#44403c" strokeWidth="2.2" />
          <circle cx="18" cy="39" r="3.5" fill="#fef08a" stroke="#713f12" strokeWidth="1.2" />
          <circle cx="62" cy="39" r="3.5" fill="#fde047" stroke="#713f12" strokeWidth="1.2" />
          <circle cx="40" cy="14" r="5" fill="#fef08a" stroke="#78350f" strokeWidth="1.8" />
        </g>
      );

    case "custom_mil_espelho_vida":
      return (
        <g>
          <linearGradient id={`xev_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#991b1b" />
            <stop offset="50%" stopColor="#312e81" />
            <stop offset="100%" stopColor="#0e7490" />
          </linearGradient>
          <rect width="80" height="80" fill={`url(#xev_${uid})`} />
          <circle cx="40" cy="40" r="24" fill="#0f172a" stroke="#facc15" strokeWidth="3.5" />
          <path d="M40 16A24 24 0 0 1 40 64A12 12 0 0 1 40 40A12 12 0 0 0 40 16Z" fill="#f43f5e" />
          <path d="M40 64A24 24 0 0 1 40 16A12 12 0 0 1 40 40A12 12 0 0 0 40 64Z" fill="#38bdf8" />
          <circle cx="40" cy="28" r="4.5" fill="#38bdf8" stroke="#fff" strokeWidth="1.4" />
          <circle cx="40" cy="52" r="4.5" fill="#f43f5e" stroke="#fff" strokeWidth="1.4" />
          <path d="M10 26A34 34 0 0 1 28 10" fill="none" stroke="#fef08a" strokeWidth="3" strokeLinecap="round" />
          <polygon points="28,6 34,12 24,14" fill="#fef08a" />
          <path d="M70 54A34 34 0 0 1 52 70" fill="none" stroke="#fef08a" strokeWidth="3" strokeLinecap="round" />
          <polygon points="52,74 46,68 56,66" fill="#fef08a" />
        </g>
      );

    case "custom_mil_eclipse_fate":
      return (
        <g>
          <radialGradient id={`xef_${uid}`} cx="50%" cy="50%" r="72%">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="40%" stopColor="#ea580c" />
            <stop offset="72%" stopColor="#4c1d95" />
            <stop offset="100%" stopColor="#050314" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xef_${uid})`} />
          <circle cx="40" cy="40" r="21" fill="#090314" stroke="#fef08a" strokeWidth="3.5" />
          <path d="M4 58C24 22 48 68 76 16" fill="none" stroke="#f43f5e" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M6 18C32 64 52 10 74 62" fill="none" stroke="#facc15" strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="24" cy="42" r="4" fill="#fff" stroke="#f43f5e" strokeWidth="1.6" />
          <circle cx="56" cy="36" r="4" fill="#fef08a" stroke="#b45309" strokeWidth="1.6" />
          <circle cx="14" cy="14" r="2" fill="#fff" />
          <circle cx="68" cy="28" r="2" fill="#fef9c3" />
          <circle cx="64" cy="68" r="2.2" fill="#fff" />
        </g>
      );

    /* ============ 32 EXPANSION SUNDRIES ============ */
    case "custom_sun_maca":
      return (
        <g>
          <radialGradient id={`xma_${uid}`} cx="50%" cy="42%" r="68%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="55%" stopColor="#86efac" />
            <stop offset="100%" stopColor="#16a34a" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xma_${uid})`} />
          <path d="M40 24C40 16 44 12 46 10" stroke="#78350f" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M42 20C50 10 62 12 62 20C54 26 44 24 42 20Z" fill="#22c55e" stroke="#14532d" strokeWidth="2" />
          <path d="M40 24C28 18 14 26 16 46C18 62 30 70 40 66C50 70 62 62 64 46C66 26 52 18 40 24Z" fill="#dc2626" stroke="#450a0a" strokeWidth="2.6" strokeLinejoin="round" />
          <ellipse cx="29" cy="40" rx="5.5" ry="11" transform="rotate(-14 29 40)" fill="#fca5a5" opacity="0.72" />
          <circle cx="27" cy="33" r="2.4" fill="#ffffff" />
        </g>
      );

    case "custom_sun_pao":
      return (
        <g>
          <radialGradient id={`xpa_${uid}`} cx="50%" cy="45%" r="70%">
            <stop offset="0%" stopColor="#fefce8" />
            <stop offset="55%" stopColor="#fde68a" />
            <stop offset="100%" stopColor="#b45309" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xpa_${uid})`} />
          <path d="M26 24C22 18 28 14 26 10M40 20C36 14 42 10 40 6M54 24C50 18 56 14 54 10" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.85" />
          <ellipse cx="40" cy="48" rx="30" ry="19" fill="#d97706" stroke="#451a03" strokeWidth="2.8" />
          <ellipse cx="40" cy="45" rx="26" ry="14" fill="#f59e0b" />
          <path d="M22 40L30 50M36 36L44 50M50 38L58 48" stroke="#fef3c7" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M18 54C30 62 50 62 62 54" fill="none" stroke="#78350f" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );

    case "custom_sun_mel":
      return (
        <g>
          <radialGradient id={`xme_${uid}`} cx="50%" cy="38%" r="70%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="55%" stopColor="#facc15" />
            <stop offset="100%" stopColor="#a16207" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xme_${uid})`} />
          <path d="M26 24H54C64 32 66 56 54 68H26C14 56 16 32 26 24Z" fill="#f59e0b" stroke="#78350f" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M24 26H56C56 34 50 38 46 34C42 42 36 42 34 32C28 38 24 34 24 26Z" fill="#fef08a" stroke="#b45309" strokeWidth="1.6" />
          <rect x="23" y="17" width="34" height="9" rx="4" fill="#d97706" stroke="#451a03" strokeWidth="2" />
          <path d="M46 22L64 8" stroke="#78350f" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="64" cy="9" rx="6" ry="4" transform="rotate(-35 64 9)" fill="#b45309" stroke="#451a03" strokeWidth="1.6" />
          <ellipse cx="29" cy="50" rx="4" ry="8" fill="#fef9c3" opacity="0.7" />
        </g>
      );

    case "custom_sun_torta":
      return (
        <g>
          <radialGradient id={`xto_${uid}`} cx="50%" cy="40%" r="70%">
            <stop offset="0%" stopColor="#fff1f2" />
            <stop offset="55%" stopColor="#fda4af" />
            <stop offset="100%" stopColor="#9f1239" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xto_${uid})`} />
          <ellipse cx="40" cy="54" rx="31" ry="13" fill="#f8fafc" stroke="#475569" strokeWidth="2.2" />
          <path d="M16 48L40 20L64 48C56 56 24 56 16 48Z" fill="#f59e0b" stroke="#78350f" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M22 46L40 26L58 46Z" fill="#be123c" />
          <path d="M28 46L42 30M36 48L50 34M26 38L52 40M32 32L48 34" stroke="#fcd34d" strokeWidth="3" strokeLinecap="round" />
          <circle cx="40" cy="24" r="5" fill="#e11d48" stroke="#4c0519" strokeWidth="1.6" />
          <circle cx="38" cy="22" r="1.6" fill="#fff" />
        </g>
      );

    case "custom_sun_nectar":
      return (
        <g>
          <radialGradient id={`xne_${uid}`} cx="50%" cy="32%" r="70%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="45%" stopColor="#fef08a" />
            <stop offset="100%" stopColor="#ea580c" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xne_${uid})`} />
          <path d="M40 4V14M18 14L26 22M62 14L54 22M10 34H20M60 34H70" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
          <path d="M22 30H58C58 50 48 56 40 56C32 56 22 50 22 30Z" fill="#facc15" stroke="#78350f" strokeWidth="2.6" />
          <ellipse cx="40" cy="30" rx="18" ry="5" fill="#fb923c" stroke="#78350f" strokeWidth="2" />
          <path d="M40 56V68M27 69H53" stroke="#eab308" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M40 16C34 24 34 28 40 32C46 28 46 24 40 16Z" fill="#fef08a" stroke="#b45309" strokeWidth="1.6" />
        </g>
      );

    case "custom_sun_sopa":
      return (
        <g>
          <radialGradient id={`xso_${uid}`} cx="50%" cy="40%" r="68%">
            <stop offset="0%" stopColor="#fef3c7" />
            <stop offset="55%" stopColor="#fb923c" />
            <stop offset="100%" stopColor="#7c2d12" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xso_${uid})`} />
          <path d="M28 24C24 18 32 14 28 8M42 22C38 16 46 12 42 6M56 24C52 18 60 14 56 8" fill="none" stroke="#fff7ed" strokeWidth="2.8" strokeLinecap="round" opacity="0.9" />
          <path d="M12 42H68C66 60 54 69 40 69C26 69 14 60 12 42Z" fill="#f8fafc" stroke="#334155" strokeWidth="2.6" />
          <path d="M16 46H64C62 51 18 51 16 46Z" fill="#dc2626" />
          <ellipse cx="40" cy="42" rx="26" ry="8.5" fill="#fb923c" stroke="#7c2d12" strokeWidth="2" />
          <circle cx="30" cy="41" r="3" fill="#4ade80" />
          <circle cx="46" cy="43" r="3" fill="#fde047" />
          <circle cx="39" cy="39" r="2.2" fill="#f8fafc" />
          <path d="M49 38L66 20" stroke="#78350f" strokeWidth="4" strokeLinecap="round" />
        </g>
      );

    case "custom_sun_cha":
      return (
        <g>
          <radialGradient id={`xch_${uid}`} cx="50%" cy="40%" r="68%">
            <stop offset="0%" stopColor="#ecfdf5" />
            <stop offset="55%" stopColor="#6ee7b7" />
            <stop offset="100%" stopColor="#065f46" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xch_${uid})`} />
          <path d="M22 30H54V48C54 60 46 66 38 66C30 66 22 60 22 48Z" fill="#10b981" stroke="#064e3b" strokeWidth="2.5" />
          <path d="M54 35C64 35 66 48 54 52" fill="none" stroke="#064e3b" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M54 35C63 35 65 48 54 52" fill="none" stroke="#34d399" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="38" cy="30" rx="16" ry="5" fill="#a7f3d0" stroke="#064e3b" strokeWidth="2" />
          <path d="M28 24C26 16 32 14 30 8M44 22C42 15 48 12 46 7" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" opacity="0.88" />
          <path d="M36 52C32 42 42 36 48 40C46 50 40 54 36 52Z" fill="#d9f99d" stroke="#14532d" strokeWidth="1.5" />
        </g>
      );

    case "custom_sun_banquete":
      return (
        <g>
          <radialGradient id={`xba_${uid}`} cx="50%" cy="40%" r="70%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="55%" stopColor="#be123c" />
            <stop offset="100%" stopColor="#4c0519" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xba_${uid})`} />
          <ellipse cx="40" cy="56" rx="33" ry="12" fill="#e2e8f0" stroke="#334155" strokeWidth="2.4" />
          <path d="M18 52C18 32 32 24 44 28C54 32 58 44 56 54Z" fill="#b45309" stroke="#451a03" strokeWidth="2.4" />
          <path d="M46 42L62 34" stroke="#f8fafc" strokeWidth="4" strokeLinecap="round" />
          <circle cx="63" cy="33" r="4" fill="#f8fafc" stroke="#475569" strokeWidth="1.4" />
          <circle cx="24" cy="48" r="5" fill="#9333ea" stroke="#3b0764" strokeWidth="1.4" />
          <circle cx="32" cy="52" r="5" fill="#a855f7" stroke="#3b0764" strokeWidth="1.4" />
          <circle cx="26" cy="56" r="5" fill="#7e22ce" stroke="#3b0764" strokeWidth="1.4" />
          <path d="M14 20H28L25 34H17Z" fill="#facc15" stroke="#78350f" strokeWidth="1.8" />
          <path d="M21 34V42M16 42H26" stroke="#facc15" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );

    case "custom_sun_fruto_vida":
      return (
        <g>
          <radialGradient id={`xfv_${uid}`} cx="50%" cy="40%" r="68%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="50%" stopColor="#4ade80" />
            <stop offset="100%" stopColor="#065f46" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xfv_${uid})`} />
          <path d="M40 24C26 16 14 30 18 48C22 60 36 68 40 70C44 68 58 60 62 48C66 30 54 16 40 24Z" fill="#f43f5e" stroke="#881337" strokeWidth="2.4" />
          <path d="M40 24C34 22 24 30 26 48C28 58 36 64 40 66C44 64 52 58 54 48C56 30 46 22 40 24Z" fill="#fde047" opacity="0.55" />
          <path d="M39 24C32 10 18 10 16 18C24 22 34 24 39 24Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.8" />
          <path d="M41 24C48 10 62 10 64 18C56 22 46 24 41 24Z" fill="#4ade80" stroke="#14532d" strokeWidth="1.8" />
          <circle cx="30" cy="36" r="3" fill="#ffffff" opacity="0.88" />
          <path d="M12 36L16 38M68 34L64 36M40 6V12" stroke="#fef9c3" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );

    case "custom_sun_bandagem":
      return (
        <g>
          <radialGradient id={`xbn_${uid}`} cx="50%" cy="45%" r="68%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="60%" stopColor="#fecaca" />
            <stop offset="100%" stopColor="#dc2626" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xbn_${uid})`} />
          <ellipse cx="32" cy="40" rx="14" ry="20" fill="#f8fafc" stroke="#334155" strokeWidth="2.4" />
          <path d="M32 20H54C62 20 68 29 68 40C68 51 62 60 54 60H32" fill="#e2e8f0" stroke="#334155" strokeWidth="2.4" />
          <ellipse cx="32" cy="40" rx="6" ry="9" fill="#94a3b8" stroke="#334155" strokeWidth="2" />
          <path d="M46 31V49M37 40H55" stroke="#dc2626" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M44 58L66 64L62 72L36 62Z" fill="#f8fafc" stroke="#334155" strokeWidth="2" />
        </g>
      );

    case "custom_sun_gota_azul":
      return (
        <g>
          <radialGradient id={`xga_${uid}`} cx="50%" cy="42%" r="68%">
            <stop offset="0%" stopColor="#e0f2fe" />
            <stop offset="55%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xga_${uid})`} />
          <circle cx="40" cy="44" r="28" fill="none" stroke="#bae6fd" strokeWidth="1.6" strokeDasharray="5 5" opacity="0.7" />
          <path d="M40 12C22 36 18 46 18 52A22 22 0 0 0 62 52C62 46 58 36 40 12Z" fill="#38bdf8" stroke="#f0f9ff" strokeWidth="2.6" />
          <ellipse cx="32" cy="48" rx="5.5" ry="10.5" transform="rotate(-16 32 48)" fill="#ffffff" opacity="0.75" />
          <path d="M18 18V26M14 22H22M62 24V30M59 27H65" stroke="#fef9c3" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );

    case "custom_sun_frasco_azul":
      return (
        <g>
          <radialGradient id={`xfa_${uid}`} cx="50%" cy="40%" r="68%">
            <stop offset="0%" stopColor="#c7d2fe" />
            <stop offset="55%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#1e1b4b" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xfa_${uid})`} />
          <rect x="33" y="10" width="14" height="9" rx="2.5" fill="#b45309" stroke="#451a03" strokeWidth="1.8" />
          <path d="M35 19V30L20 46V64C20 68 28 70 40 70C52 70 60 68 60 64V46L45 30V19Z" fill="#e0f2fe" stroke="#1e3a8a" strokeWidth="2.5" />
          <path d="M23 48H57V63C57 65 50 67 40 67C30 67 23 65 23 63Z" fill="#0ea5e9" />
          <polygon points="40,42 42,48 48,48 43,52 45,58 40,54 35,58 37,52 32,48 38,48" fill="#fef08a" stroke="#1e3a8a" strokeWidth="0.9" />
          <circle cx="29" cy="58" r="2.2" fill="#e0f2fe" />
        </g>
      );

    case "custom_sun_orvalho_lua":
      return (
        <g>
          <radialGradient id={`xol_${uid}`} cx="50%" cy="35%" r="72%">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="48%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#0f172a" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xol_${uid})`} />
          <path d="M28 14C14 26 14 52 28 64C42 74 62 64 62 48C46 58 28 46 28 30C28 24 28 18 28 14Z" fill="#e2e8f0" stroke="#312e81" strokeWidth="2.4" />
          <circle cx="48" cy="36" r="14" fill="#dbeafe" stroke="#fef08a" strokeWidth="2.2" />
          <circle cx="48" cy="36" r="9" fill="#93c5fd" />
          <circle cx="44" cy="32" r="3" fill="#ffffff" />
          <circle cx="16" cy="18" r="2" fill="#fef9c3" />
          <circle cx="66" cy="16" r="2.2" fill="#fff" />
        </g>
      );

    case "custom_sun_tonico":
      return (
        <g>
          <radialGradient id={`xtc_${uid}`} cx="50%" cy="45%" r="70%">
            <stop offset="0%" stopColor="#fdf4ff" />
            <stop offset="55%" stopColor="#c084fc" />
            <stop offset="100%" stopColor="#3b0764" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xtc_${uid})`} />
          <rect x="33" y="10" width="14" height="9" rx="2.5" fill="#d97706" stroke="#451a03" strokeWidth="1.8" />
          <path d="M34 19V28C20 32 16 48 22 62C26 70 54 70 58 62C64 48 60 32 46 28V19Z" fill="#ffffff" stroke="#1e293b" strokeWidth="2.6" />
          <path d="M40 30C26 32 20 46 24 60C28 66 36 67 40 67Z" fill="#f43f5e" />
          <path d="M40 30C54 32 60 46 56 60C52 66 44 67 40 67Z" fill="#0ea5e9" />
          <path d="M40 28V67" stroke="#ffffff" strokeWidth="2.4" />
          <circle cx="31" cy="50" r="2.5" fill="#fff" opacity="0.85" />
          <circle cx="49" cy="48" r="2.5" fill="#fff" opacity="0.85" />
        </g>
      );

    case "custom_sun_essencia":
      return (
        <g>
          <radialGradient id={`xes_${uid}`} cx="50%" cy="40%" r="68%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="50%" stopColor="#99f6e4" />
            <stop offset="100%" stopColor="#0f766e" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xes_${uid})`} />
          <path d="M18 32C18 14 48 12 62 24" fill="none" stroke="#fef08a" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
          <polygon points="40,14 50,24 40,32 30,24" fill="#c084fc" stroke="#581c87" strokeWidth="2" />
          <polygon points="40,32 60,46 52,68 28,68 20,46" fill="#ecfeff" stroke="#155e75" strokeWidth="2.6" />
          <polygon points="40,38 55,48 48,65 32,65 25,48" fill="#5eead4" />
          <circle cx="34" cy="50" r="3" fill="#ffffff" />
          <circle cx="62" cy="18" r="3" fill="#f5d0fe" />
        </g>
      );

    case "custom_sun_elixir_fogo":
      return (
        <g>
          <radialGradient id={`xefg_${uid}`} cx="50%" cy="45%" r="68%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="52%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#450a0a" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xefg_${uid})`} />
          <path d="M40 8C28 20 26 30 30 36C34 26 42 22 40 8Z" fill="#fde047" />
          <rect x="33" y="14" width="14" height="8" rx="2" fill="#78350f" stroke="#290f02" strokeWidth="1.8" />
          <path d="M34 22V30L18 46C14 58 24 70 40 70C56 70 66 58 62 46L46 30V22Z" fill="#fef3c7" stroke="#7f1d1d" strokeWidth="2.5" />
          <path d="M21 50C21 61 29 66 40 66C51 66 59 61 59 50L52 40H28Z" fill="#dc2626" />
          <path d="M40 38C33 46 33 56 40 61C47 56 47 46 40 38Z" fill="#fb923c" />
          <circle cx="31" cy="52" r="2.6" fill="#fef08a" />
        </g>
      );

    case "custom_sun_bolsa_ouro":
      return (
        <g>
          <radialGradient id={`xbo_${uid}`} cx="50%" cy="42%" r="68%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="55%" stopColor="#eab308" />
            <stop offset="100%" stopColor="#713f12" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xbo_${uid})`} />
          <circle cx="24" cy="24" r="7" fill="#fde047" stroke="#78350f" strokeWidth="2" />
          <circle cx="56" cy="22" r="6.5" fill="#facc15" stroke="#78350f" strokeWidth="2" />
          <path d="M26 24L40 28L54 24L48 34C64 40 66 56 58 66C50 72 30 72 22 66C14 56 16 40 32 34Z" fill="#b45309" stroke="#451a03" strokeWidth="2.6" />
          <path d="M29 33H51" stroke="#dc2626" strokeWidth="4" strokeLinecap="round" />
          <circle cx="40" cy="53" r="10" fill="#fde047" stroke="#78350f" strokeWidth="2" />
          <text x="40" y="58" textAnchor="middle" fontSize="13" fontWeight="900" fill="#78350f">¥</text>
        </g>
      );

    case "custom_sun_lingote":
      return (
        <g>
          <radialGradient id={`xli_${uid}`} cx="50%" cy="40%" r="68%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="48%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#854d0e" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xli_${uid})`} />
          <polygon points="10,62 20,44 48,44 38,62" fill="#eab308" stroke="#713f12" strokeWidth="2.2" />
          <polygon points="18,44 26,38 48,38 48,44" fill="#fef08a" stroke="#713f12" strokeWidth="1.8" />
          <polygon points="34,64 44,46 72,46 62,64" fill="#facc15" stroke="#713f12" strokeWidth="2.2" />
          <polygon points="42,46 50,40 72,40 72,46" fill="#fef9c3" stroke="#713f12" strokeWidth="1.8" />
          <polygon points="22,42 32,24 60,24 50,42" fill="#facc15" stroke="#713f12" strokeWidth="2.4" />
          <polygon points="32,24 40,18 62,18 60,24" fill="#ffffff" stroke="#713f12" strokeWidth="1.8" />
          <path d="M16 18V28M11 23H21M66 16V24M62 20H70" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );

    case "custom_sun_pergaminho":
      return (
        <g>
          <radialGradient id={`xpr_${uid}`} cx="50%" cy="45%" r="68%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="58%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#451a03" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xpr_${uid})`} />
          <rect x="20" y="16" width="40" height="48" rx="4" fill="#fef3c7" stroke="#78350f" strokeWidth="2.5" />
          <rect x="14" y="12" width="52" height="10" rx="5" fill="#d97706" stroke="#451a03" strokeWidth="2.2" />
          <rect x="14" y="58" width="52" height="10" rx="5" fill="#d97706" stroke="#451a03" strokeWidth="2.2" />
          <path d="M27 30H53M27 38H49M27 46H43" stroke="#0284c7" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="50" cy="48" r="8" fill="#dc2626" stroke="#450a0a" strokeWidth="1.8" />
          <circle cx="50" cy="48" r="3.5" fill="#fca5a5" />
        </g>
      );

    case "custom_sun_cesta_itens":
      return (
        <g>
          <radialGradient id={`xci_${uid}`} cx="50%" cy="40%" r="70%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="55%" stopColor="#4ade80" />
            <stop offset="100%" stopColor="#166534" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xci_${uid})`} />
          <path d="M18 40C18 14 62 14 62 40" fill="none" stroke="#92400e" strokeWidth="5.5" strokeLinecap="round" />
          <circle cx="28" cy="36" r="8" fill="#facc15" stroke="#78350f" strokeWidth="2" />
          <polygon points="44,24 52,32 48,42 36,42 32,32" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="2" />
          <rect x="48" y="22" width="14" height="19" rx="2" fill="#f43f5e" stroke="#4c0519" strokeWidth="1.8" transform="rotate(14 55 32)" />
          <path d="M12 40H68L60 66H20Z" fill="#d97706" stroke="#451a03" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M18 49H62M20 58H60M28 40V66M40 40V66M52 40V66" stroke="#78350f" strokeWidth="1.8" />
        </g>
      );

    case "custom_sun_taxa_sombra":
      return (
        <g>
          <radialGradient id={`xts_${uid}`} cx="50%" cy="42%" r="70%">
            <stop offset="0%" stopColor="#fed7aa" />
            <stop offset="55%" stopColor="#92400e" />
            <stop offset="100%" stopColor="#1c1917" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xts_${uid})`} />
          <rect x="20" y="12" width="38" height="48" rx="3" fill="#fef3c7" stroke="#451a03" strokeWidth="2.4" transform="rotate(-6 39 36)" />
          <path d="M27 24H48M27 32H44" stroke="#78350f" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="48" cy="48" r="11" fill="#dc2626" stroke="#450a0a" strokeWidth="2" />
          <text x="48" y="53" textAnchor="middle" fontSize="14" fontWeight="900" fill="#fef08a">¥</text>
          <circle cx="18" cy="56" r="8" fill="#facc15" stroke="#713f12" strokeWidth="2" />
          <path d="M62 24L68 18M62 32L70 32" stroke="#fde047" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );

    case "custom_sun_carta_mercen":
      return (
        <g>
          <radialGradient id={`xcm_${uid}`} cx="50%" cy="40%" r="70%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="55%" stopColor="#b45309" />
            <stop offset="100%" stopColor="#1e293b" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xcm_${uid})`} />
          <polygon points="40,10 64,20 60,48 40,68 20,48 16,20" fill="#facc15" stroke="#451a03" strokeWidth="2.6" strokeLinejoin="round" />
          <polygon points="40,17 57,24 54,46 40,60 26,46 23,24" fill="#991b1b" />
          <path d="M28 50L52 26M52 50L28 26" stroke="#f8fafc" strokeWidth="4" strokeLinecap="round" />
          <circle cx="40" cy="38" r="5" fill="#fde047" stroke="#78350f" strokeWidth="1.6" />
          <path d="M24 50L32 54M56 50L48 54" stroke="#facc15" strokeWidth="3" strokeLinecap="round" />
        </g>
      );

    case "custom_sun_bomba_fumaca":
      return (
        <g>
          <radialGradient id={`xbf_${uid}`} cx="50%" cy="42%" r="70%">
            <stop offset="0%" stopColor="#f1f5f9" />
            <stop offset="55%" stopColor="#64748b" />
            <stop offset="100%" stopColor="#0f172a" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xbf_${uid})`} />
          <circle cx="24" cy="24" r="11" fill="#e2e8f0" opacity="0.82" />
          <circle cx="56" cy="22" r="10" fill="#cbd5e1" opacity="0.75" />
          <circle cx="62" cy="40" r="9" fill="#e2e8f0" opacity="0.65" />
          <circle cx="38" cy="48" r="20" fill="#334155" stroke="#0f172a" strokeWidth="2.8" />
          <ellipse cx="32" cy="40" rx="5" ry="7" transform="rotate(-28 32 40)" fill="#94a3b8" opacity="0.6" />
          <rect x="33" y="24" width="10" height="7" rx="2" fill="#475569" stroke="#0f172a" strokeWidth="1.8" />
          <path d="M38 24C40 14 48 12 52 16" fill="none" stroke="#a16207" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="53" cy="16" r="4.5" fill="#fde047" stroke="#dc2626" strokeWidth="1.6" />
        </g>
      );

    case "custom_sun_granada_luz":
      return (
        <g>
          <radialGradient id={`xgl_${uid}`} cx="50%" cy="50%" r="68%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="50%" stopColor="#fef08a" />
            <stop offset="100%" stopColor="#ca8a04" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xgl_${uid})`} />
          <polygon points="40,2 46,28 76,12 52,36 78,46 50,48 64,76 40,54 16,76 30,48 2,46 28,36 4,12 34,28" fill="#ffffff" opacity="0.9" />
          <rect x="29" y="22" width="22" height="36" rx="7" fill="#334155" stroke="#0f172a" strokeWidth="2.4" />
          <rect x="32" y="31" width="16" height="18" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.8" />
          <rect x="33" y="16" width="14" height="7" rx="2" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.8" />
        </g>
      );

    case "custom_sun_po_sonifero":
      return (
        <g>
          <radialGradient id={`xps_${uid}`} cx="50%" cy="40%" r="70%">
            <stop offset="0%" stopColor="#f5d0fe" />
            <stop offset="55%" stopColor="#7c3aed" />
            <stop offset="100%" stopColor="#14532d" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xps_${uid})`} />
          <path d="M28 24L40 30L52 24L48 36C62 42 64 56 54 66H26C16 56 18 42 32 36Z" fill="#a855f7" stroke="#3b0764" strokeWidth="2.6" />
          <path d="M30 34H50" stroke="#4ade80" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="24" cy="18" r="3" fill="#bbf7d0" />
          <circle cx="38" cy="14" r="3.5" fill="#fef08a" />
          <circle cx="56" cy="16" r="2.8" fill="#d8b4fe" />
          <circle cx="64" cy="28" r="2.4" fill="#bbf7d0" />
          <path d="M36 48C32 49 32 56 38 56C44 56 44 52 40 50Z" fill="#fef08a" />
        </g>
      );

    case "custom_sun_selo_mudo":
      return (
        <g>
          <radialGradient id={`xsm_${uid}`} cx="50%" cy="45%" r="70%">
            <stop offset="0%" stopColor="#fecaca" />
            <stop offset="55%" stopColor="#6b21a8" />
            <stop offset="100%" stopColor="#090314" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xsm_${uid})`} />
          <rect x="23" y="10" width="34" height="60" rx="3" fill="#fef3c7" stroke="#991b1b" strokeWidth="3" />
          <rect x="27" y="14" width="26" height="52" fill="none" stroke="#dc2626" strokeWidth="1.5" />
          <circle cx="40" cy="40" r="11" fill="none" stroke="#581c87" strokeWidth="3.6" />
          <path d="M32 48L48 32" stroke="#581c87" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M34 22H46M34 58H46" stroke="#991b1b" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );

    case "custom_sun_frasco_gelo":
      return (
        <g>
          <radialGradient id={`xfg_${uid}`} cx="50%" cy="42%" r="68%">
            <stop offset="0%" stopColor="#f0f9ff" />
            <stop offset="55%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0c4a6e" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xfg_${uid})`} />
          <polygon points="40,10 47,20 40,26 33,20" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.8" />
          <path d="M34 24V34L18 52C16 62 24 70 40 70C56 70 64 62 62 52L46 34V24Z" fill="#bae6fd" stroke="#0369a1" strokeWidth="2.6" />
          <path d="M22 52C22 61 29 66 40 66C51 66 58 61 58 52L50 44H30Z" fill="#0284c7" />
          <path d="M40 46V60M33 53H47M35 48L45 58M45 48L35 58" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          <polygon points="14,32 22,38 18,46" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.2" />
          <polygon points="66,30 58,38 62,46" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.2" />
        </g>
      );

    case "custom_sun_bateria_adr":
      return (
        <g>
          <radialGradient id={`xba2_${uid}`} cx="50%" cy="45%" r="68%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="55%" stopColor="#ea580c" />
            <stop offset="100%" stopColor="#450a0a" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xba2_${uid})`} />
          <g transform="rotate(-38 40 40)">
            <rect x="28" y="18" width="24" height="40" rx="5" fill="#fef3c7" stroke="#1e293b" strokeWidth="2.6" />
            <rect x="31" y="34" width="18" height="21" rx="2" fill="#ef4444" />
            <rect x="33" y="10" width="14" height="8" rx="2" fill="#94a3b8" stroke="#1e293b" strokeWidth="2" />
            <path d="M40 58V72" stroke="#cbd5e1" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M36 28H44M36 38H44M36 48H44" stroke="#334155" strokeWidth="1.8" />
          </g>
          <path d="M58 14L48 28H56L48 42" fill="none" stroke="#fef08a" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );

    case "custom_sun_lotus_puro":
      return (
        <g>
          <radialGradient id={`xlp_${uid}`} cx="50%" cy="38%" r="70%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="50%" stopColor="#bae6fd" />
            <stop offset="100%" stopColor="#0891b2" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xlp_${uid})`} />
          <ellipse cx="40" cy="60" rx="28" ry="8" fill="#67e8f9" stroke="#ffffff" strokeWidth="2" />
          <path d="M40 56C20 56 12 42 18 32C28 36 36 44 40 56Z" fill="#f9a8d4" stroke="#9d174d" strokeWidth="2" />
          <path d="M40 56C60 56 68 42 62 32C52 36 44 44 40 56Z" fill="#f9a8d4" stroke="#9d174d" strokeWidth="2" />
          <path d="M40 56C26 48 24 28 30 22C36 30 38 42 40 56Z" fill="#fbcfe8" stroke="#9d174d" strokeWidth="2" />
          <path d="M40 56C54 48 56 28 50 22C44 30 42 42 40 56Z" fill="#fbcfe8" stroke="#9d174d" strokeWidth="2" />
          <path d="M40 56C32 42 32 22 40 14C48 22 48 42 40 56Z" fill="#ffffff" stroke="#be185d" strokeWidth="2.2" />
          <circle cx="40" cy="48" r="5" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" />
        </g>
      );

    case "custom_sun_talism_guard":
      return (
        <g>
          <radialGradient id={`xtg_${uid}`} cx="50%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="48%" stopColor="#fef08a" />
            <stop offset="100%" stopColor="#2563eb" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xtg_${uid})`} />
          <path d="M24 6L40 24L56 6" fill="none" stroke="#1d4ed8" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M12 42C20 30 30 34 32 44C20 48 14 48 12 42Z" fill="#ffffff" stroke="#ca8a04" strokeWidth="1.8" />
          <path d="M68 42C60 30 50 34 48 44C60 48 66 48 68 42Z" fill="#ffffff" stroke="#ca8a04" strokeWidth="1.8" />
          <circle cx="40" cy="44" r="19" fill="#facc15" stroke="#78350f" strokeWidth="2.6" />
          <polygon points="40,26 44,38 56,42 44,46 40,58 36,46 24,42 36,38" fill="#ffffff" stroke="#ca8a04" strokeWidth="1.6" />
          <circle cx="40" cy="42" r="4" fill="#38bdf8" />
        </g>
      );

    case "custom_sun_dados_caos":
      return (
        <g>
          <radialGradient id={`xdc_${uid}`} cx="50%" cy="45%" r="70%">
            <stop offset="0%" stopColor="#f5d0fe" />
            <stop offset="52%" stopColor="#6b21a8" />
            <stop offset="100%" stopColor="#0f172a" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xdc_${uid})`} />
          <rect x="20" y="10" width="40" height="7" rx="3" fill="#eab308" stroke="#713f12" strokeWidth="2" />
          <rect x="20" y="63" width="40" height="7" rx="3" fill="#eab308" stroke="#713f12" strokeWidth="2" />
          <path d="M25 17H55C55 32 45 36 42 40C45 44 55 48 55 63H25C25 48 35 44 38 40C35 36 25 32 25 17Z" fill="#f8fafc" fillOpacity="0.88" stroke="#312e81" strokeWidth="2.4" />
          <path d="M29 22H51C49 30 43 34 40 36C37 34 31 30 29 22Z" fill="#f43f5e" />
          <path d="M40 36V54" stroke="#facc15" strokeWidth="2.4" />
          <path d="M28 62C31 54 35 50 40 49C45 50 49 54 52 62Z" fill="#a855f7" />
          <circle cx="14" cy="30" r="2.2" fill="#fef08a" />
          <circle cx="66" cy="48" r="2.4" fill="#67e8f9" />
        </g>
      );

    case "custom_sun_garra_ladino":
      return (
        <g>
          <radialGradient id={`xgr_${uid}`} cx="48%" cy="45%" r="70%">
            <stop offset="0%" stopColor="#99f6e4" />
            <stop offset="55%" stopColor="#0f766e" />
            <stop offset="100%" stopColor="#0f172a" />
          </radialGradient>
          <rect width="80" height="80" fill={`url(#xgr_${uid})`} />
          <rect x="44" y="14" width="19" height="27" rx="3" fill="#fef3c7" stroke="#b91c1c" strokeWidth="2" transform="rotate(16 53 27)" />
          <rect x="34" y="12" width="19" height="27" rx="3" fill="#f8fafc" stroke="#1d4ed8" strokeWidth="2" transform="rotate(-6 43 25)" />
          <path d="M16 58L22 38C24 32 30 32 30 38V44L34 26C36 20 42 22 40 30L38 42L46 28C49 23 55 27 52 34L44 50L56 42C61 39 64 46 58 52L38 68H18Z" fill="#7c2d12" stroke="#290f02" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M14 58H42V68H14Z" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
          <path d="M14 58H42" stroke="#facc15" strokeWidth="3" />
        </g>
      );

    default:
      return null;
  }
}
