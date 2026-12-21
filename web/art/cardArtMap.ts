import type { CardDefinition } from "../../engine/types";
import { BESPOKE_SVG_CARD_IDS } from "../components/ExpansionSvgArt";

export type CardArtKey =
  | "sword"
  | "axe"
  | "bow"
  | "vampire"
  | "dagger"
  | "plus"
  | "fire_blade"
  | "water_trident"
  | "wood_staff"
  | "earth_hammer"
  | "light_blade"
  | "dark_scythe"
  | "shield"
  | "elemental_armor"
  | "rainbow_curtain"
  | "mirror"
  | "super_mirror"
  | "ring"
  | "miracle_offensive"
  | "miracle_heal"
  | "miracle_curse"
  | "potion"
  | "elixir"
  | "coins"
  | "herb"
  | "guardian_charm"
  | "string_of_fate"
  | "trade_buy"
  | "trade_sell"
  | "trade_exchange";

const KEY_BY_ID: Record<string, CardArtKey> = {
  // Weapons
  off_clava_bronze: "axe",
  off_espada_ferro: "sword",
  off_espada_aco: "sword",
  off_arco_caca: "bow",
  off_machado_ogro: "axe",
  off_lamina_vampirica: "vampire",
  off_adaga_frio: "dagger",
  off_chuva_flechas: "bow",
  off_plus_pedra: "plus",
  off_plus_pena: "plus",
  off_plus_brasa: "fire_blade",
  off_plus_gota: "water_trident",
  off_plus_espinho: "wood_staff",
  off_plus_seixo: "earth_hammer",
  off_espada_fogo: "fire_blade",
  off_tridente_agua: "water_trident",
  off_cajado_madeira: "wood_staff",
  off_martelo_terra: "earth_hammer",
  off_espada_luz: "light_blade",
  off_foice_trevas: "dark_scythe",

  // Armors
  off_escudo_couro: "shield",
  off_armadura_ferro: "shield",
  off_armadura_aco: "shield",
  off_escudo_ceu: "shield",
  off_manto_fogo: "elemental_armor",
  off_manto_agua: "elemental_armor",
  off_escudo_madeira: "elemental_armor",
  off_escudo_pedra: "elemental_armor",
  off_cortina_arco_iris: "rainbow_curtain",
  off_escudo_espelhado: "mirror",
  off_super_espelho: "super_mirror",
  off_anel_marte: "ring",
  off_anel_plutao: "ring",
  off_anel_venus: "ring",

  // Miracles
  off_milagre_chama: "miracle_offensive",
  off_milagre_onda: "miracle_offensive",
  off_milagre_raio_luz: "light_blade",
  off_milagre_nevoa_trevas: "miracle_curse",
  off_milagre_cura: "miracle_heal",
  off_milagre_purificacao: "miracle_heal",
  off_milagre_clarao: "miracle_curse",
  off_milagre_silencio: "miracle_curse",

  // Sundries
  off_pocao_cura: "potion",
  off_elixir_mana: "elixir",
  off_saco_moedas: "coins",
  off_erva_medicinal: "herb",
  off_agua_benta: "potion",
  off_amuleto_guardiao: "guardian_charm",
  off_fio_destino: "string_of_fate",
  off_fruta_nevoa: "miracle_curse",

  // New official weapons
  off_adaga_prata: "dagger",
  off_lanca_cavalaria: "sword",
  off_maca_gravidade: "axe",
  off_espada_fantasma: "sword",
  off_faca_anjo: "light_blade",
  off_arco_ascensao: "light_blade",
  off_zarabatana: "wood_staff",
  off_chicote_fogo: "fire_blade",
  off_lanca_gelo: "water_trident",
  off_machado_madeira: "wood_staff",
  off_clava_titan: "earth_hammer",
  off_lanca_solar: "fire_blade",
  off_espada_abismo: "dark_scythe",
  off_plus_faisca: "fire_blade",
  off_plus_sombra: "dark_scythe",
  off_plus_cristal: "light_blade",

  // New official armors
  off_elmo_couro: "shield",
  off_elmo_aco: "shield",
  off_armadura_energia: "shield",
  off_escudo_titanio: "shield",
  off_coroa_fogo: "elemental_armor",
  off_escudo_chamas: "elemental_armor",
  off_coroa_agua: "elemental_armor",
  off_escudo_oceano: "elemental_armor",
  off_manto_floresta: "elemental_armor",
  off_armadura_rocha: "elemental_armor",
  off_manto_arco_iris: "rainbow_curtain",
  off_anel_mercurio: "ring",
  off_anel_jupiter: "ring",
  off_anel_saturno: "ring",
  off_anel_sol: "ring",
  off_anel_lua: "ring",

  // New official miracles
  off_milagre_fumaca: "miracle_curse",
  off_milagre_avalanche: "miracle_offensive",
  off_milagre_trovao: "light_blade",
  off_milagre_terremoto: "miracle_offensive",
  off_milagre_espinhos: "wood_staff",
  off_milagre_praga: "miracle_curse",
  off_milagre_sonho: "miracle_curse",
  off_milagre_desejo: "miracle_heal",

  // New official sundries
  off_orvalho_coracao: "potion",
  off_elixir_supremo: "elixir",
  off_bau_tesouro: "coins",
  off_trombeta_guardiao: "guardian_charm",
  off_espelho_bolso: "mirror",
  off_fruta_frio: "miracle_curse",
  off_po_clarao: "miracle_curse",
  off_incenso_sonho: "miracle_curse",

  // Custom cards
  custom_espada_eco: "fire_blade",
  custom_lanca_vacuo: "sword",
  custom_martelo_divida: "earth_hammer",
  custom_escudo_rachado: "mirror",
  custom_manto_fumaca: "rainbow_curtain",
  custom_espinhos_vidro: "shield",
  custom_imposto_guerra: "coins",
  custom_troca_equivalente: "miracle_curse",
  custom_dado_destino: "string_of_fate",
  custom_selo_silencio: "miracle_curse",
  custom_bolsa_furada: "coins",
  custom_pocao_adrenalina: "potion",
  custom_contrato_mercenario: "guardian_charm",

  // Trade
  off_trade_buy: "trade_buy",
  off_trade_sell: "trade_sell",
  off_trade_exchange: "trade_exchange"
};

/** All 351 non-trade cards (98 official + 13 custom + 240 expansion)
 *  backed by unique painted WebP art in web/public/art/.
 *  The 6 Trade cards (3 official + 3 expansion) stay crisp schematic vectors. */
export const PAINTED_OFFICIAL_IDS: ReadonlySet<string> = new Set([
  // Weapons (36)
  "off_clava_bronze",
  "off_espada_ferro",
  "off_espada_aco",
  "off_arco_caca",
  "off_machado_ogro",
  "off_lamina_vampirica",
  "off_adaga_frio",
  "off_chuva_flechas",
  "off_plus_pedra",
  "off_plus_pena",
  "off_plus_brasa",
  "off_plus_gota",
  "off_plus_espinho",
  "off_plus_seixo",
  "off_espada_fogo",
  "off_tridente_agua",
  "off_cajado_madeira",
  "off_martelo_terra",
  "off_espada_luz",
  "off_foice_trevas",
  "off_adaga_prata",
  "off_lanca_cavalaria",
  "off_maca_gravidade",
  "off_espada_fantasma",
  "off_faca_anjo",
  "off_arco_ascensao",
  "off_zarabatana",
  "off_chicote_fogo",
  "off_lanca_gelo",
  "off_machado_madeira",
  "off_clava_titan",
  "off_lanca_solar",
  "off_espada_abismo",
  "off_plus_faisca",
  "off_plus_sombra",
  "off_plus_cristal",
  // Armors (30)
  "off_escudo_couro",
  "off_armadura_ferro",
  "off_armadura_aco",
  "off_escudo_ceu",
  "off_manto_fogo",
  "off_manto_agua",
  "off_escudo_madeira",
  "off_escudo_pedra",
  "off_cortina_arco_iris",
  "off_escudo_espelhado",
  "off_super_espelho",
  "off_anel_marte",
  "off_anel_plutao",
  "off_anel_venus",
  "off_elmo_couro",
  "off_elmo_aco",
  "off_armadura_energia",
  "off_escudo_titanio",
  "off_coroa_fogo",
  "off_escudo_chamas",
  "off_coroa_agua",
  "off_escudo_oceano",
  "off_manto_floresta",
  "off_armadura_rocha",
  "off_manto_arco_iris",
  "off_anel_mercurio",
  "off_anel_jupiter",
  "off_anel_saturno",
  "off_anel_sol",
  "off_anel_lua",
  // Miracles (16)
  "off_milagre_chama",
  "off_milagre_onda",
  "off_milagre_raio_luz",
  "off_milagre_nevoa_trevas",
  "off_milagre_cura",
  "off_milagre_purificacao",
  "off_milagre_clarao",
  "off_milagre_silencio",
  "off_milagre_fumaca",
  "off_milagre_avalanche",
  "off_milagre_trovao",
  "off_milagre_terremoto",
  "off_milagre_espinhos",
  "off_milagre_praga",
  "off_milagre_sonho",
  "off_milagre_desejo",
  // Sundries (16)
  "off_pocao_cura",
  "off_elixir_mana",
  "off_saco_moedas",
  "off_erva_medicinal",
  "off_agua_benta",
  "off_amuleto_guardiao",
  "off_fio_destino",
  "off_fruta_nevoa",
  "off_orvalho_coracao",
  "off_elixir_supremo",
  "off_bau_tesouro",
  "off_trombeta_guardiao",
  "off_espelho_bolso",
  "off_fruta_frio",
  "off_po_clarao",
  "off_incenso_sonho",
  // Custom cards (13)
  "custom_espada_eco",
  "custom_lanca_vacuo",
  "custom_martelo_divida",
  "custom_escudo_rachado",
  "custom_manto_fumaca",
  "custom_espinhos_vidro",
  "custom_imposto_guerra",
  "custom_troca_equivalente",
  "custom_dado_destino",
  "custom_selo_silencio",
  "custom_bolsa_furada",
  "custom_pocao_adrenalina",
  "custom_contrato_mercenario",
  // Expansion weapons (92 unique painted icons)
  "custom_lanca_ferro",
  "custom_katana_vento",
  "custom_funda_caca",
  "custom_alabarda_real",
  "custom_montante_guerra",
  "custom_martelo_colosso",
  "custom_sabre_mercenario",
  "custom_adaga_ladino",
  "custom_lamina_sangrenta",
  "custom_cimitarra_sanguessuga",
  "custom_bordao_monge",
  "custom_besta_pesada",
  "custom_chicote_corrente",
  "custom_foice_ceifadora",
  "custom_manopla_bruta",
  "custom_macete_cobranca",
  "custom_espada_bersek",
  "custom_arco_triplo",
  "custom_florete_duelista",
  "custom_tranca_pesada",
  "custom_sabre_brasa",
  "custom_lanca_magma",
  "custom_machado_ignis",
  "custom_arco_fogo",
  "custom_adaga_cinzas",
  "custom_cajado_infernal",
  "custom_lamina_fenix",
  "custom_marreta_fornalha",
  "custom_leque_vulcao",
  "custom_espada_salamandra",
  "custom_sabre_mar",
  "custom_arpao_profundo",
  "custom_machado_glaciar",
  "custom_arco_geada",
  "custom_adaga_neblina",
  "custom_cajado_tsunami",
  "custom_lamina_sereia",
  "custom_malho_iceberg",
  "custom_leque_moncao",
  "custom_espada_orvalho",
  "custom_lamina_bambu",
  "custom_lanca_cipos",
  "custom_marreta_sequoia",
  "custom_arco_espinho",
  "custom_adaga_toxina",
  "custom_cajado_raiz",
  "custom_chicote_flor",
  "custom_machado_ent",
  "custom_leque_petal",
  "custom_espada_bosque",
  "custom_picareta_granito",
  "custom_lanca_basalto",
  "custom_machado_quartz",
  "custom_funda_meteoro",
  "custom_adaga_obsidia",
  "custom_cajado_duna",
  "custom_martelo_ouro",
  "custom_clava_montanha",
  "custom_leque_areia",
  "custom_espada_cobre",
  "custom_adaga_aurora",
  "custom_lanca_cometa",
  "custom_espada_serafim",
  "custom_arco_prisma",
  "custom_bastao_estrelar",
  "custom_lamina_sol",
  "custom_espada_zenite",
  "custom_martelo_astral",
  "custom_adaga_eclipse",
  "custom_lanca_vazio",
  "custom_foice_lunar",
  "custom_chicote_treva",
  "custom_plus_punhal",
  "custom_plus_garra",
  "custom_plus_corrente",
  "custom_plus_dente",
  "custom_plus_moeda",
  "custom_plus_centelha",
  "custom_plus_lava",
  "custom_plus_tocha",
  "custom_plus_geada",
  "custom_plus_onda",
  "custom_plus_bolha",
  "custom_plus_semente",
  "custom_plus_galho",
  "custom_plus_polen",
  "custom_plus_cascalho",
  "custom_plus_rocha",
  "custom_plus_ambar",
  "custom_plus_luz_pura",
  "custom_plus_lumen",
  "custom_plus_treva",
  // Expansion armors (74 unique painted icons)
  "custom_broquel_madeira",
  "custom_luvas_couro",
  "custom_colete_malha",
  "custom_escudo_torre",
  "custom_peitoral_cavaleiro",
  "custom_escudo_gladiador",
  "custom_armadura_prata",
  "custom_cota_guardiao",
  "custom_muralha_aco",
  "custom_escudo_adamante",
  "custom_capa_seda",
  "custom_botas_vento",
  "custom_elmo_sereno",
  "custom_manto_medico",
  "custom_escudo_dourado",
  "custom_escudo_astral_m",
  "custom_manto_neblina_d",
  "custom_couraca_espinho",
  "custom_elmo_guerra",
  "custom_grevas_ferro",
  "custom_bracelete_aco",
  "custom_escudo_bordo",
  "custom_cota_tatica",
  "custom_bastiao_supremo",
  "custom_elmo_fogo",
  "custom_manto_brasa",
  "custom_peitoral_lava",
  "custom_escudo_rubi",
  "custom_capa_cinza",
  "custom_grevas_magma",
  "custom_bracelete_sol",
  "custom_cota_vulcanica",
  "custom_tiara_fenix",
  "custom_elmo_aqua",
  "custom_manto_gelo",
  "custom_peitoral_coral",
  "custom_escudo_safira",
  "custom_capa_nevoa_a",
  "custom_grevas_chuva",
  "custom_bracelete_mar",
  "custom_cota_abissal",
  "custom_tiara_lago",
  "custom_elmo_folha",
  "custom_manto_musgo",
  "custom_peitoral_carvalho",
  "custom_escudo_esmeralda",
  "custom_capa_cipo",
  "custom_grevas_casca",
  "custom_bracelete_flora",
  "custom_cota_druida",
  "custom_tiara_sylvana",
  "custom_elmo_pedra",
  "custom_manto_arenito",
  "custom_peitoral_granito",
  "custom_escudo_topazio",
  "custom_capa_quartzo",
  "custom_grevas_marmore",
  "custom_bracelete_ferro_e",
  "custom_cota_tectonica",
  "custom_tiara_gema",
  "custom_veu_aurora",
  "custom_cortina_cristal",
  "custom_manto_opala",
  "custom_barreira_prisma",
  "custom_broquel_reflexo",
  "custom_espelho_fissura",
  "custom_espelho_celeste",
  "custom_anel_furia",
  "custom_anel_neblina",
  "custom_anel_trovao",
  "custom_anel_sanguessuga",
  "custom_anel_fortuna",
  "custom_anel_vital",
  "custom_anel_peste",
  // Expansion miracles (32 unique painted icons)
  "custom_mil_bola_fogo",
  "custom_mil_erupcao",
  "custom_mil_labareda",
  "custom_mil_jato_agua",
  "custom_mil_mare_alta",
  "custom_mil_nevasca",
  "custom_mil_dardo_flora",
  "custom_mil_temp_folhas",
  "custom_mil_raiz_vamp",
  "custom_mil_pedregulho",
  "custom_mil_deslizamento",
  "custom_mil_areia_oro",
  "custom_mil_seta_luz",
  "custom_mil_juizo_final",
  "custom_mil_chama_divina",
  "custom_mil_impacto_puro",
  "custom_mil_meteoro_ne",
  "custom_mil_sentenca_treva",
  "custom_mil_graca_menor",
  "custom_mil_milagre_vida",
  "custom_mil_orvalho_grupo",
  "custom_mil_bencao_clara",
  "custom_mil_sabedoria",
  "custom_mil_oraculo_m",
  "custom_mil_furia_sagrada",
  "custom_mil_chamado_guard",
  "custom_mil_meditacao",
  "custom_mil_vigor_terra",
  "custom_mil_gripe_tatica",
  "custom_mil_febre_alta",
  "custom_mil_nevoa_esp",
  "custom_mil_relampago_c",
  // Remaining 10 expansion miracles (sheet M3)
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
  // 32 expansion sundries (sheets S1 & S2)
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

export const PAINTED_CARD_IDS = PAINTED_OFFICIAL_IDS;

export function getCardArtKey(card: CardDefinition): CardArtKey {
  const mapped = KEY_BY_ID[card.id];
  if (mapped) return mapped;

  if (card.tags.includes("reflect_all")) return "super_mirror";
  if (card.tags.includes("bounce_attack")) return "mirror";
  if (card.tags.includes("blocks_any_element")) return "rainbow_curtain";
  if (card.tags.includes("ring")) return "ring";
  if (card.tags.includes("phenomenon")) return "string_of_fate";
  if (card.tags.includes("guardian")) return "guardian_charm";
  if (card.plus) return "plus";

  if (card.type === "trade") {
    if (card.tradeKind === "buy") return "trade_buy";
    if (card.tradeKind === "sell") return "trade_sell";
    return "trade_exchange";
  }

  if (card.type === "miracle") {
    if (card.power > 0) return "miracle_offensive";
    if (card.tags.includes("heal") || card.tags.includes("cleanse")) return "miracle_heal";
    return "miracle_curse";
  }

  if (card.type === "sundry") {
    if (card.tags.includes("economy")) return "coins";
    if (card.tags.includes("mp")) return "elixir";
    if (card.tags.includes("cleanse")) return "herb";
    return "potion";
  }

  if (card.type === "armor") {
    return card.element === "none" ? "shield" : "elemental_armor";
  }

  switch (card.element) {
    case "fire":
      return "fire_blade";
    case "water":
      return "water_trident";
    case "wood":
      return "wood_staff";
    case "earth":
      return "earth_hammer";
    case "light":
      return "light_blade";
    case "dark":
      return "dark_scythe";
    default:
      return card.tags.includes("ranged") ? "bow" : "sword";
  }
}

export function getOptionalCustomArtUrl(cardId: string): string | null {
  if (PAINTED_OFFICIAL_IDS.has(cardId)) {
    return `/art/${cardId}.webp`;
  }
  return null;
}

function hashCardId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const ARCHETYPE_ART_POOLS: Record<string, string[]> = {
  // Weapons
  weapon_none: [
    "off_espada_ferro",
    "off_espada_aco",
    "off_lanca_cavalaria",
    "off_clava_bronze",
    "off_machado_ogro",
    "off_maca_gravidade",
    "off_espada_fantasma",
    "off_lamina_vampirica",
    "off_adaga_prata",
    "off_arco_caca",
    "off_chuva_flechas",
    "custom_lanca_vacuo"
  ],
  weapon_none_plus: ["off_plus_pedra", "off_plus_pena", "off_adaga_prata"],
  weapon_fire: ["off_espada_fogo", "off_chicote_fogo", "off_lanca_solar", "custom_espada_eco"],
  weapon_fire_plus: ["off_plus_brasa", "off_plus_faisca", "off_espada_fogo"],
  weapon_water: ["off_tridente_agua", "off_lanca_gelo", "off_adaga_frio"],
  weapon_water_plus: ["off_plus_gota", "off_lanca_gelo", "off_adaga_frio"],
  weapon_wood: ["off_cajado_madeira", "off_machado_madeira", "off_zarabatana"],
  weapon_wood_plus: ["off_plus_espinho", "off_zarabatana", "off_machado_madeira"],
  weapon_earth: ["off_martelo_terra", "off_clava_titan", "custom_martelo_divida"],
  weapon_earth_plus: ["off_plus_seixo", "off_clava_titan", "off_martelo_terra"],
  weapon_light: ["off_espada_luz", "off_faca_anjo", "off_arco_ascensao"],
  weapon_light_plus: ["off_plus_cristal", "off_faca_anjo", "off_espada_luz"],
  weapon_dark: ["off_foice_trevas", "off_espada_abismo"],
  weapon_dark_plus: ["off_plus_sombra", "off_espada_abismo"],

  // Armors
  armor_none: [
    "off_escudo_couro",
    "off_armadura_ferro",
    "off_armadura_aco",
    "off_escudo_ceu",
    "off_elmo_couro",
    "off_elmo_aco",
    "off_armadura_energia",
    "off_escudo_titanio"
  ],
  armor_fire: ["off_manto_fogo", "off_coroa_fogo", "off_escudo_chamas"],
  armor_water: ["off_manto_agua", "off_coroa_agua", "off_escudo_oceano"],
  armor_wood: ["off_escudo_madeira", "off_manto_floresta"],
  armor_earth: ["off_escudo_pedra", "off_armadura_rocha"],
  armor_light: ["off_cortina_arco_iris", "off_manto_arco_iris"],
  armor_dark: ["off_armadura_energia", "off_escudo_titanio"],
  armor_rainbow: ["off_cortina_arco_iris", "off_manto_arco_iris"],
  armor_mirror: ["off_escudo_espelhado", "custom_escudo_rachado"],
  armor_super_mirror: ["off_super_espelho"],
  armor_ring: [
    "off_anel_marte",
    "off_anel_plutao",
    "off_anel_venus",
    "off_anel_mercurio",
    "off_anel_jupiter",
    "off_anel_saturno",
    "off_anel_sol",
    "off_anel_lua"
  ],

  // Miracles
  miracle_atk_fire: ["off_milagre_chama", "off_lanca_solar"],
  miracle_atk_water: ["off_milagre_onda", "off_milagre_avalanche"],
  miracle_atk_wood: ["off_milagre_espinhos", "off_cajado_madeira"],
  miracle_atk_earth: ["off_milagre_terremoto", "off_clava_titan"],
  miracle_atk_light: ["off_milagre_raio_luz", "off_milagre_trovao"],
  miracle_atk_dark: ["off_milagre_nevoa_trevas", "off_espada_abismo"],
  miracle_atk_none: ["off_milagre_avalanche", "off_milagre_terremoto", "off_milagre_trovao"],
  miracle_heal: ["off_milagre_cura", "off_milagre_purificacao", "off_milagre_desejo"],
  miracle_curse: [
    "off_milagre_clarao",
    "off_milagre_silencio",
    "off_milagre_fumaca",
    "off_milagre_praga",
    "off_milagre_sonho",
    "custom_selo_silencio"
  ],
  miracle_economy: ["custom_imposto_guerra", "off_bau_tesouro"],
  miracle_swap: ["custom_troca_equivalente"],
  miracle_phenomenon: ["custom_dado_destino", "off_fio_destino"],
  miracle_guardian: ["off_amuleto_guardiao", "off_trombeta_guardiao"],

  // Sundries
  sundry_heal: ["off_pocao_cura", "off_orvalho_coracao", "off_agua_benta", "custom_pocao_adrenalina"],
  sundry_cleanse: ["off_erva_medicinal", "off_agua_benta"],
  sundry_mp: ["off_elixir_mana", "off_elixir_supremo"],
  sundry_economy: ["off_saco_moedas", "off_bau_tesouro", "custom_bolsa_furada"],
  sundry_buff: ["custom_pocao_adrenalina", "off_elixir_supremo"],
  sundry_guardian: ["off_amuleto_guardiao", "off_trombeta_guardiao", "custom_contrato_mercenario"],
  sundry_phenomenon: ["off_fio_destino", "custom_dado_destino"],
  sundry_status: ["off_fruta_nevoa", "off_fruta_frio", "off_po_clarao", "off_incenso_sonho"],
  sundry_control: ["off_espelho_bolso", "custom_bolsa_furada"]
};

const HUE_SHIFTS = [-14, -8, -4, 0, 6, 10, 14];
const SAT_SHIFTS = [1.0, 1.08, 1.14, 0.94];

export function getPaintedCardVisual(
  card: CardDefinition
): { url: string; filter?: string } | null {
  if (PAINTED_OFFICIAL_IDS.has(card.id)) {
    return { url: `/art/${card.id}.webp` };
  }
  if (BESPOKE_SVG_CARD_IDS.has(card.id) || card.type === "trade") {
    return null;
  }

  let poolKey = "weapon_none";
  if (card.type === "weapon") {
    poolKey = `weapon_${card.element}${card.plus ? "_plus" : ""}`;
  } else if (card.type === "armor") {
    if (card.tags.includes("reflect_all")) poolKey = "armor_super_mirror";
    else if (card.tags.includes("bounce_attack") || card.tags.includes("reflect_elemental_double_physical"))
      poolKey = "armor_mirror";
    else if (card.tags.includes("blocks_any_element")) poolKey = "armor_rainbow";
    else if (card.tags.includes("ring")) poolKey = "armor_ring";
    else if (card.tags.includes("halve_damage_redraw")) poolKey = "armor_none";
    else if (card.tags.includes("glass_thorns")) poolKey = "armor_none";
    else poolKey = `armor_${card.element}`;
  } else if (card.type === "miracle") {
    if (card.power > 0) poolKey = `miracle_atk_${card.element}`;
    else if (card.tags.includes("swap")) poolKey = "miracle_swap";
    else if (card.tags.includes("phenomenon")) poolKey = "miracle_phenomenon";
    else if (card.tags.includes("guardian")) poolKey = "miracle_guardian";
    else if (card.tags.includes("economy")) poolKey = "miracle_economy";
    else if (card.tags.includes("heal") || card.tags.includes("cleanse") || card.tags.includes("mp") || card.tags.includes("draw"))
      poolKey = "miracle_heal";
    else poolKey = "miracle_curse";
  } else if (card.type === "sundry") {
    if (card.tags.includes("guardian")) poolKey = "sundry_guardian";
    else if (card.tags.includes("phenomenon")) poolKey = "sundry_phenomenon";
    else if (card.tags.includes("economy")) poolKey = "sundry_economy";
    else if (card.tags.includes("buff")) poolKey = "sundry_buff";
    else if (card.tags.includes("mp")) poolKey = "sundry_mp";
    else if (card.tags.includes("cleanse") && !card.tags.includes("heal")) poolKey = "sundry_cleanse";
    else if (card.tags.includes("status") || card.tags.includes("disease")) poolKey = "sundry_status";
    else if (card.tags.includes("control")) poolKey = "sundry_control";
    else poolKey = "sundry_heal";
  }

  const pool = ARCHETYPE_ART_POOLS[poolKey] ?? ARCHETYPE_ART_POOLS.weapon_none;
  const h = hashCardId(card.id);
  const chosenId = pool[h % pool.length];
  const hue = HUE_SHIFTS[(h >>> 4) % HUE_SHIFTS.length];
  const sat = SAT_SHIFTS[(h >>> 8) % SAT_SHIFTS.length];
  const filter = hue === 0 && sat === 1 ? undefined : `hue-rotate(${hue}deg) saturate(${sat})`;
  return { url: `/art/${chosenId}.webp`, filter };
}

export function getGuardianArtUrl(guardianId: string): string {
  return `/art/${guardianId}.webp`;
}

export function getPhenomenonArtUrl(phenomenonId: string): string {
  return `/art/${phenomenonId}.webp`;
}

export function getDevilArtUrl(devilId: string): string {
  return `/art/${devilId}.webp`;
}

export function isFoilCard(card: CardDefinition): boolean {
  return (
    card.element === "light" ||
    card.element === "dark" ||
    card.type === "miracle" ||
    card.tags.includes("reflect_all") ||
    card.tags.includes("bounce_attack") ||
    card.tags.includes("blocks_any_element") ||
    card.tags.includes("phenomenon")
  );
}
