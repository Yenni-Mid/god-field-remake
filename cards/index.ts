import weaponsData from "./official/weapons.json";
import armorsData from "./official/armors.json";
import miraclesData from "./official/miracles.json";
import sundriesData from "./official/sundries.json";
import tradesData from "./official/trades.json";
import guardiansData from "./official/guardians.json";
import phenomenaData from "./official/phenomena.json";
import devilsData from "./official/devils.json";
import customPackData from "./custom/custom_pack.json";
import expansionWeaponsData from "./custom/expansion_weapons.json";
import expansionArmorsData from "./custom/expansion_armors.json";
import expansionMiraclesData from "./custom/expansion_miracles.json";
import expansionSundriesData from "./custom/expansion_sundries.json";
import expansionTradesData from "./custom/expansion_trades.json";
import expansionGuardiansData from "./custom/expansion_guardians.json";
import expansionPhenomenaData from "./custom/expansion_phenomena.json";
import expansionDevilsData from "./custom/expansion_devils.json";
import type {
  CardDefinition,
  CardRegistry,
  DevilDefinition,
  GuardianDefinition,
  PhenomenonDefinition
} from "../engine/types";

export function buildRegistry(
  cards: CardDefinition[],
  guardians: GuardianDefinition[],
  phenomena: PhenomenonDefinition[],
  devils: DevilDefinition[] = []
): CardRegistry {
  const cardsById: Record<string, CardDefinition> = {};
  for (const card of cards) {
    cardsById[card.id] = card;
  }
  const guardiansById: Record<string, GuardianDefinition> = {};
  for (const guardian of guardians) {
    guardiansById[guardian.id] = guardian;
  }
  const phenomenaById: Record<string, PhenomenonDefinition> = {};
  for (const phenomenon of phenomena) {
    phenomenaById[phenomenon.id] = phenomenon;
  }
  const devilsById: Record<string, DevilDefinition> = {};
  for (const devil of devils) {
    devilsById[devil.id] = devil;
  }
  return {
    cards,
    cardsById,
    guardians,
    guardiansById,
    phenomena,
    phenomenaById,
    devils,
    devilsById
  };
}

export function loadOfficialRegistry(): CardRegistry {
  const cards: CardDefinition[] = [
    ...(weaponsData as CardDefinition[]),
    ...(armorsData as CardDefinition[]),
    ...(miraclesData as CardDefinition[]),
    ...(sundriesData as CardDefinition[]),
    ...(tradesData as CardDefinition[])
  ];
  return buildRegistry(
    cards,
    guardiansData as GuardianDefinition[],
    phenomenaData as PhenomenonDefinition[],
    devilsData as DevilDefinition[]
  );
}

export function loadCustomCards(): CardDefinition[] {
  return [
    ...(customPackData as CardDefinition[]),
    ...(expansionWeaponsData as CardDefinition[]),
    ...(expansionArmorsData as CardDefinition[]),
    ...(expansionMiraclesData as CardDefinition[]),
    ...(expansionSundriesData as CardDefinition[]),
    ...(expansionTradesData as CardDefinition[])
  ];
}

export const CUSTOM_CARD_COUNT: number = loadCustomCards().length;

export function loadFullRegistry(): CardRegistry {
  const base = mergeCustomCards(loadOfficialRegistry(), loadCustomCards());
  return buildRegistry(
    base.cards,
    [...base.guardians, ...(expansionGuardiansData as GuardianDefinition[])],
    [...base.phenomena, ...(expansionPhenomenaData as PhenomenonDefinition[])],
    [...base.devils, ...(expansionDevilsData as DevilDefinition[])]
  );
}

export function mergeCustomCards(
  base: CardRegistry,
  customCards: CardDefinition[]
): CardRegistry {
  return buildRegistry(
    [...base.cards, ...customCards],
    base.guardians,
    base.phenomena,
    base.devils
  );
}
