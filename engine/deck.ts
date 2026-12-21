import {
  MAX_HAND_SIZE,
  type CardDefinition,
  type CardInstance,
  type CardRegistry,
  type GameState,
  type PlayerState,
  type Rng
} from "./types";
import { maybeTriggerDevil } from "./devils";

export function appendLog(
  state: GameState,
  type: string,
  message: string,
  data?: Record<string, unknown>
): void {
  state.log.push({
    id: state.nextUid++,
    turn: state.turnNumber,
    type,
    message,
    data
  });
  if (state.log.length > 200) {
    state.log.splice(0, state.log.length - 200);
  }
}

export function pickWeightedCard(
  registry: CardRegistry,
  rng: Rng,
  excludeCardId?: string
): CardDefinition {
  const pool =
    excludeCardId && registry.cards.length > 1
      ? registry.cards.filter((c) => c.id !== excludeCardId)
      : registry.cards;
  const totalWeight = pool.reduce((sum, card) => sum + card.weight, 0);
  let roll = rng() * totalWeight;
  for (const card of pool) {
    roll -= card.weight;
    if (roll < 0) {
      return card;
    }
  }
  return pool[pool.length - 1];
}

export function createCardInstance(state: GameState, cardId: string): CardInstance {
  return {
    uid: `c_${state.nextUid++}`,
    cardId
  };
}

export function drawCard(
  state: GameState,
  player: PlayerState,
  registry: CardRegistry,
  rng: Rng,
  silent = false
): CardInstance | null {
  if (player.hand.length >= MAX_HAND_SIZE) {
    if (!silent) {
      appendLog(state, "hand_full", `${player.name} atingiu o limite de ${MAX_HAND_SIZE} cartas.`);
    }
    return null;
  }

  let drawn = pickWeightedCard(registry, rng);
  let morphedFrom: CardDefinition | null = null;
  if (player.statuses.includes("dream") && rng() < 0.5) {
    morphedFrom = drawn;
    drawn = pickWeightedCard(registry, rng, drawn.id);
  }

  const instance = createCardInstance(state, drawn.id);
  player.hand.push(instance);

  if (morphedFrom && !silent) {
    appendLog(
      state,
      "dream_morph",
      `Sonho! Uma carta comprada por ${player.name} se transformou em outra carta!`,
      { playerId: player.id }
    );
  }

  if (!silent) {
    maybeTriggerDevil(state, player, registry, rng);
  }

  return instance;
}

export function drawCards(
  state: GameState,
  player: PlayerState,
  count: number,
  registry: CardRegistry,
  rng: Rng,
  silent = false
): CardInstance[] {
  const result: CardInstance[] = [];
  for (let i = 0; i < count; i++) {
    const card = drawCard(state, player, registry, rng, silent);
    if (!card) break;
    result.push(card);
  }
  return result;
}

export function removeCardByUid(player: PlayerState, uid: string): CardInstance | null {
  const idx = player.hand.findIndex((c) => c.uid === uid);
  if (idx === -1) return null;
  const [removed] = player.hand.splice(idx, 1);
  return removed;
}
