export type Element = "none" | "fire" | "water" | "wood" | "earth" | "light" | "dark";

export type CardType = "weapon" | "armor" | "miracle" | "sundry" | "trade";

export type CardNamespace = "official" | "custom";

export type CardTarget =
  | "self"
  | "single_enemy"
  | "all_enemies"
  | "any_player"
  | "all_players"
  | "none";

export type TradeKind = "buy" | "sell" | "exchange";

export type DiseaseStage = "cold" | "fever" | "hell" | "heaven";

export type TacticalStatus = "flash" | "fog" | "dream" | "silence";

export type PlayerBuff = "adrenaline";

export type GameMode = "ffa" | "teams" | "boss";

export type TeamId = "blue" | "red";

export type RulePreset = "classic" | "blitz" | "marathon";

export type BotSpeed = "calm" | "normal" | "fast";

export interface LastResolution {
  id: number;
  kind: "attack" | "miracle" | "sell" | "buy" | "sundry" | "trade" | "pray" | "discard";
  attackerId: string;
  defenderId?: string;
  attackCardIds: string[];
  defenseCardIds: string[];
  attackElement: Element;
  attackPower: number;
  defensePower: number;
  outcome:
    | "damage"
    | "blocked"
    | "miss"
    | "dark_ko"
    | "sell_paid"
    | "reflect"
    | "effect"
    | "pray";
  finalDamage: number;
  summary: string;
  targetIds?: string[];
  effectBadges?: string[];
  guardianId?: string;
  guardianMoveName?: string;
}

export interface PlayerMatchStats {
  damageDealt: number;
  biggestHit: number;
  healingDone: number;
  reflections: number;
  kills: number;
  turnsPlayed: number;
}

export const PRESET_STATS: Record<RulePreset, { hp: number; mp: number; yen: number; label: string }> = {
  classic: { hp: 40, mp: 10, yen: 20, label: "Clássico (40 HP)" },
  blitz: { hp: 20, mp: 10, yen: 15, label: "Blitz (20 HP)" },
  marathon: { hp: 80, mp: 15, yen: 30, label: "Maratona (80 HP)" }
};

export function createEmptyStats(): PlayerMatchStats {
  return {
    damageDealt: 0,
    biggestHit: 0,
    healingDone: 0,
    reflections: 0,
    kills: 0,
    turnsPlayed: 0
  };
}

export function areAllies(
  state: Pick<GameState, "mode">,
  a: Pick<PlayerState, "id" | "team">,
  b: Pick<PlayerState, "id" | "team">
): boolean {
  if (a.id === b.id) return true;
  return state.mode !== "ffa" && a.team !== null && b.team !== null && a.team === b.team;
}

export function recordDamageStat(state: GameState, attackerId: string | undefined, amount: number): void {
  if (!attackerId || amount <= 0) return;
  const entry = state.stats[attackerId];
  if (!entry) return;
  entry.damageDealt += amount;
  if (amount > entry.biggestHit) entry.biggestHit = amount;
}

export function recordHealStat(state: GameState, playerId: string | undefined, amount: number): void {
  if (!playerId || amount <= 0) return;
  const entry = state.stats[playerId];
  if (!entry) return;
  entry.healingDone += amount;
}

export type TriggerEvent =
  | "on_play"
  | "on_hit"
  | "on_defend"
  | "on_blocked"
  | "on_defend_damaged"
  | "on_turn_start"
  | "on_turn_end";

export interface TriggerDefinition {
  event: TriggerEvent;
  effect: string;
  value?: number | string;
  status?: string;
  chance?: number;
}

export interface CardDefinition {
  id: string;
  name: string;
  originalName?: string;
  namespace: CardNamespace;
  type: CardType;
  element: Element;
  mpCost: number;
  power: number;
  accuracy?: number;
  plus?: boolean;
  tradeKind?: TradeKind;
  target: CardTarget;
  price: number;
  weight: number;
  tags: string[];
  triggers: TriggerDefinition[];
  description: string;
}

export interface GuardianMove {
  name: string;
  weight: number;
  kind:
    | "attack"
    | "heal_hp"
    | "heal_mp"
    | "heal_hp_mp"
    | "cleanse_or_heal"
    | "gain_yen"
    | "steal_yen"
    | "gift_opponent_yen"
    | "inflict_status"
    | "inflict_disease"
    | "draw_card"
    | "random_miracle"
    | "grant_adrenaline"
    | "drain_hp";
  power?: number;
  element?: Element;
  accuracy?: number;
  aoe?: boolean;
  value?: number;
  status?: TacticalStatus | DiseaseStage;
  onHitStatus?: TacticalStatus;
  drain?: boolean;
}

export interface GuardianDefinition {
  id: string;
  name: string;
  originalName?: string;
  element: Element;
  domain?: string;
  effect: string;
  value: number;
  description: string;
  moves?: GuardianMove[];
}

export interface PhenomenonDefinition {
  id: string;
  name: string;
  originalName?: string;
  effect: string;
  description: string;
}

export interface DevilDefinition {
  id: string;
  name: string;
  originalName?: string;
  effect: string;
  value: number;
  weight?: number;
  rateLabel?: string;
  description: string;
}

export interface CardRegistry {
  cards: CardDefinition[];
  cardsById: Record<string, CardDefinition>;
  guardians: GuardianDefinition[];
  guardiansById: Record<string, GuardianDefinition>;
  phenomena: PhenomenonDefinition[];
  phenomenaById: Record<string, PhenomenonDefinition>;
  devils: DevilDefinition[];
  devilsById: Record<string, DevilDefinition>;
}

export interface CardInstance {
  uid: string;
  cardId: string;
}

export interface PlayerState {
  id: string;
  name: string;
  isBot: boolean;
  hp: number;
  mp: number;
  yen: number;
  alive: boolean;
  hand: CardInstance[];
  disease: DiseaseStage | null;
  statuses: TacticalStatus[];
  buffs: PlayerBuff[];
  guardianId: string | null;
  learnedMiracles: string[];
  team: TeamId | null;
  isBoss?: boolean;
  bossPhase?: 1 | 2;
  bossMaxHp?: number;
}

export interface PendingAction {
  kind: "attack" | "miracle" | "status_miracle" | "buy" | "sell" | "enemy_sundry";
  sourceId: string;
  originSourceId: string;
  cardIds: string[];
  offeredCardUid?: string;
  offeredCardId?: string;
  price?: number;
  power: number;
  element: Element;
  accuracy: number;
  /** Accuracy already rolled & hit for the current defender (godfield.net: Hit/Miss shown before defending) */
  accuracyConfirmed?: boolean;
  triggers: TriggerDefinition[];
  defenderQueue: string[];
  currentDefenderId: string;
  bounceCount: number;
  mpSpent?: number;
  ignoreElementBonus?: boolean;
  economyDamage?: boolean;
  guardianId?: string;
  guardianMoveName?: string;
}

export interface PendingTradeBuy {
  buyerId: string;
  sellerId: string;
  revealedCardUid: string;
  revealedCardId: string;
  price: number;
}

export type GamePhase =
  | "turn_action"
  | "awaiting_defense"
  | "awaiting_trade_buy"
  | "finished";

export interface CombatEvent {
  id: number;
  turn: number;
  type: string;
  message: string;
  data?: Record<string, unknown>;
}

export interface GameOptions {
  gameId?: string;
  mode?: GameMode;
  apocalypseTurn?: number | null;
  customCardsEnabled?: boolean;
  startingHp?: number;
  startingMp?: number;
  startingYen?: number;
  turnTimerSec?: number | null;
}

export interface PlayerInput {
  id: string;
  name: string;
  isBot?: boolean;
  team?: TeamId | null;
  isBoss?: boolean;
  startingHpOverride?: number;
  startingMpOverride?: number;
  startingYenOverride?: number;
}

export interface GameState {
  id: string;
  mode: GameMode;
  turnNumber: number;
  phase: GamePhase;
  players: PlayerState[];
  currentPlayerId: string;
  pendingAction: PendingAction | null;
  pendingTradeBuy: PendingTradeBuy | null;
  lastResolution: LastResolution | null;
  winnerId: string | null;
  winnerTeam: TeamId | null;
  log: CombatEvent[];
  nextUid: number;
  apocalypseTurn: number | null;
  customCardsEnabled: boolean;
  turnTimerSec: number | null;
  turnDeadlineAt?: number | null;
  stats: Record<string, PlayerMatchStats>;
}

export type GameAction =
  | { type: "play_attack"; playerId: string; cardUids: string[]; targetId?: string }
  | {
      type: "play_miracle";
      playerId: string;
      cardUid?: string;
      miracleCardId?: string;
      targetId?: string;
    }
  | { type: "play_sundry"; playerId: string; cardUid: string; targetId?: string }
  | { type: "play_trade_buy"; playerId: string; cardUid: string; targetId: string }
  | { type: "resolve_trade_buy"; playerId: string; accept: boolean }
  | {
      type: "play_trade_sell";
      playerId: string;
      cardUid: string;
      offeredCardUid: string;
      targetId: string;
    }
  | {
      type: "play_trade_exchange";
      playerId: string;
      cardUid: string;
      hp: number;
      mp: number;
      yen: number;
    }
  | { type: "discard_cards"; playerId: string; cardUids: string[] }
  | { type: "pray"; playerId: string }
  | {
      type: "defend";
      playerId: string;
      cardUids: string[];
      redirectTargetId?: string;
    };

export type ClientGameAction = GameAction extends infer A
  ? A extends GameAction
    ? Omit<A, "playerId">
    : never
  : never;

export interface PublicPlayerView {
  id: string;
  name: string;
  isBot: boolean;
  hp: number;
  mp: number;
  yen: number;
  alive: boolean;
  handCount: number;
  hand?: CardInstance[];
  disease: DiseaseStage | null;
  statuses: TacticalStatus[];
  buffs: PlayerBuff[];
  guardianId: string | null;
  learnedMiracles: string[];
  team: TeamId | null;
  isBoss?: boolean;
  bossPhase?: 1 | 2;
  bossMaxHp?: number;
}

export interface PublicPendingTradeBuy {
  buyerId: string;
  sellerId: string;
  price: number;
  revealedCardId?: string;
}

export interface PublicGameView {
  id: string;
  mode: GameMode;
  turnNumber: number;
  phase: GamePhase;
  players: PublicPlayerView[];
  currentPlayerId: string;
  pendingAction: PendingAction | null;
  pendingTradeBuy: PublicPendingTradeBuy | null;
  lastResolution: LastResolution | null;
  winnerId: string | null;
  winnerTeam: TeamId | null;
  log: CombatEvent[];
  apocalypseTurn: number | null;
  customCardsEnabled: boolean;
  turnTimerSec: number | null;
  turnDeadlineAt: number | null;
  stats: Record<string, PlayerMatchStats>;
}

export type Rng = () => number;

export const MAX_HAND_SIZE = 18;
export const MAX_LEARNED_MIRACLES = 6;
export const STARTING_HAND_SIZE = 9;
export const STARTING_HP = 40;
export const STARTING_MP = 10;
export const STARTING_YEN = 20;
export const MAX_BOUNCE_COUNT = 10;
export const GUARDIAN_TRIGGER_CHANCE = 0.25;
export const GUARDIAN_DISMISS_CHANCE = 0.1;
export const DEVIL_TRIGGER_CHANCE = 0.25;
export const DEFAULT_APOCALYPSE_TURN = 100;
export const DISEASE_WORSEN_CHANCE = 0.05;
export const TACTICAL_STATUS_CLEAR_CHANCE = 0.25;
