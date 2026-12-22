import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  areAllies,
  type BotSpeed,
  type CardDefinition,
  type CardRegistry,
  type ClientGameAction,
  type Element,
  type LastResolution,
  type PublicGameView
} from "../../engine/types";
import type { ChatMessage, RoomSettingsInput } from "../../server/roomManager";
import type { BgmTheme } from "../utils/bgm";
import {
  canArmorBlockElement,
  combineAttackElements,
  isAnyReflector,
  isBlockMiracle,
  isBounceAttack,
  isCrackedMirror,
  isReflectAll,
  validateDefenseSelection
} from "../../engine/combat";
import { DISEASE_LABELS, STATUS_LABELS } from "../../engine/status";
import { playSfx } from "../utils/sfx";
import { getGuardianArtUrl } from "../art/cardArtMap";
import type { ClientRoomState } from "../hooks/useGameSocket";
import { BattleVfxLayer, CURSE_MINI_BG, type ActiveVfxPopup } from "./BattleVfxLayer";
import { DetailCardBox, HandCardTile, PerformedMiracleBadge } from "./CardTile";
import { DeathCinematicOverlay, WinnerFinaleOverlay } from "./EndgameOverlay";
import { GodFieldChrome } from "./GodFieldChrome";
import { ElementIcon } from "./Icons";

const PLAYER_COLORS = [
  "var(--gf-self)",
  "var(--gf-opp-1)",
  "var(--gf-opp-2)",
  "var(--gf-opp-3)",
  "var(--gf-opp-4)",
  "var(--gf-opp-5)"
];

function getHandSortRank(def: CardDefinition | undefined): number {
  if (!def) return 9999;
  if (def.type === "trade") {
    if (def.tradeKind === "exchange") return 10;
    if (def.tradeKind === "sell") return 20;
    return 30;
  }
  if (def.type === "weapon") {
    return def.plus ? 200 + def.power : 100 + def.power;
  }
  if (def.type === "armor") {
    if (def.tags.includes("reflect_all")) return 390;
    if (def.tags.includes("bounce_attack")) return 380;
    if (def.tags.includes("ring")) return 350 + def.power;
    return 300 + def.power;
  }
  if (def.type === "sundry") {
    return 400 + def.price;
  }
  return 500 + def.mpCost;
}

function getElementSquareClass(el: Element): string {
  return el === "earth" ? "stone" : el;
}

const ELEMENT_COUNTER_HINT: Record<Element, string> = {
  none: "",
  fire: "Ataque de Fogo · Defenda com Água",
  water: "Ataque de Água · Defenda com Fogo",
  wood: "Ataque de Madeira · Defenda com Terra",
  earth: "Ataque de Terra · Defenda com Madeira",
  light: "Ataque de Luz · Só Super Espelho",
  dark: "Ataque de Trevas · 1+ dano = KO!"
};

const SPEED_CHIPS: { key: BotSpeed; icon: string; title: string }[] = [
  { key: "calm", icon: "🐢", title: "Ritmo Calmo (mais tempo para ler)" },
  { key: "normal", icon: "▶", title: "Ritmo Normal" },
  { key: "fast", icon: "⚡", title: "Ritmo Rápido" }
];

type PillDeltaChip = {
  id: number;
  label: string;
  kind: "hp-loss" | "hp-gain" | "mp-change" | "yen-change";
};

function getPendingActionLabel(
  pending: NonNullable<PublicGameView["pendingAction"]>,
  registry: CardRegistry
): string {
  if (pending.kind === "sell") return `Venda $${pending.price ?? 0}`;
  if (pending.kind === "buy") return "Comprar";
  if (pending.kind === "status_miracle" || pending.kind === "enemy_sundry") {
    const def = pending.cardIds[0] ? registry.cardsById[pending.cardIds[0]] : undefined;
    return def ? (def.type === "miracle" ? `<${def.name}>` : def.name) : "Efeito";
  }
  return `${pending.accuracy < 100 && !pending.accuracyConfirmed ? `${pending.accuracy}%` : ""}ATK${pending.power}`;
}

interface GameBoardProps {
  room: ClientRoomState;
  game: PublicGameView;
  selfId: string;
  isSpectator: boolean;
  bgmTheme: BgmTheme;
  registry: CardRegistry;
  onAction: (action: ClientGameAction) => void;
  onUpdateRoomSettings: (settings: RoomSettingsInput) => void;
  onRestart: () => void;
  onReturnToLobby: () => void;
  onLeave: () => void;
  isBibleOpen: boolean;
  onOpenBible: () => void;
  onCloseBible: () => void;
  bibleContent: ReactNode;
  chatMessages: ChatMessage[];
  floatingChats: ChatMessage[];
  onSendChat: (text: string) => void;
}

export function GameBoard({
  room,
  game,
  selfId,
  isSpectator,
  bgmTheme,
  registry,
  onAction,
  onUpdateRoomSettings,
  onRestart,
  onReturnToLobby,
  onLeave,
  isBibleOpen,
  onOpenBible,
  onCloseBible,
  bibleContent,
  chatMessages,
  floatingChats,
  onSendChat
}: GameBoardProps) {
  const [selectedUids, setSelectedUids] = useState<string[]>([]);
  const [selectedLearnedMiracleId, setSelectedLearnedMiracleId] = useState<string | null>(null);
  const [discardMode, setDiscardMode] = useState(false);
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [redirectTargetId, setRedirectTargetId] = useState<string | null>(null);
  const [exHp, setExHp] = useState<number>(40);
  const [exMp, setExMp] = useState<number>(10);
  const [hoveredCard, setHoveredCard] = useState<CardDefinition | null>(null);
  const [showLogModal, setShowLogModal] = useState(false);
  const [vfxQueue, setVfxQueue] = useState<ActiveVfxPopup[]>([]);
  const [activeClash, setActiveClash] = useState<LastResolution | null>(null);
  const [pillDeltas, setPillDeltas] = useState<Record<string, PillDeltaChip[]>>({});
  const [shakeTick, setShakeTick] = useState(0);
  const [pillFlash, setPillFlash] = useState<Record<string, "hit" | "heal">>({});
  const [giftedUids, setGiftedUids] = useState<string[]>([]);
  const [endgameStage, setEndgameStage] = useState<"none" | "death" | "winner" | "summary">("none");
  const [deathReason, setDeathReason] = useState<string>("");

  const lastEventIdRef = useRef<number>(game.log[game.log.length - 1]?.id ?? 0);
  const lastResolutionIdRef = useRef<number>(game.lastResolution?.id ?? 0);
  const prevStatsByPlayerRef = useRef<Record<string, { hp: number; mp: number; yen: number }> | null>(null);
  const prevAliveRef = useRef<boolean | null>(null);
  const prevFinishedRef = useRef<boolean>(false);
  const deltaSeqRef = useRef<number>(1);
  const prevHandUidsRef = useRef<Set<string> | null>(null);
  const miniLogRef = useRef<HTMLDivElement | null>(null);

  const me = game.players.find((p) => p.id === selfId);
  const opponents = game.players.filter((p) => p.id !== selfId);
  const alivePlayers = game.players.filter((p) => p.alive);
  const aliveEnemies = game.players.filter(
    (p) => p.alive && (!me || !areAllies(game, me, p))
  );
  const aliveOpponents = aliveEnemies.length > 0 ? aliveEnemies : opponents.filter((p) => p.alive);
  const amFogged = !isSpectator && Boolean(me?.statuses.includes("fog"));

  const isMyTurn =
    !isSpectator &&
    game.phase === "turn_action" &&
    game.currentPlayerId === selfId &&
    Boolean(me?.alive);
  const isMyDefense =
    !isSpectator &&
    game.phase === "awaiting_defense" &&
    game.pendingAction?.currentDefenderId === selfId;
  const isMyBuyDecision =
    !isSpectator &&
    game.phase === "awaiting_trade_buy" &&
    game.pendingTradeBuy?.buyerId === selfId;
  const isHost = room.hostId === selfId;

  const getPlayerColor = (id: string): string => {
    if (id === selfId) return PLAYER_COLORS[0];
    const oppIdx = opponents.findIndex((o) => o.id === id);
    return PLAYER_COLORS[(oppIdx + 1) % PLAYER_COLORS.length];
  };

  useEffect(() => {
    if (selectedTargetId && alivePlayers.some((p) => p.id === selectedTargetId)) {
      return;
    }
    if (aliveOpponents.length > 0) {
      setSelectedTargetId(aliveOpponents[0].id);
    }
  }, [aliveOpponents, alivePlayers, selectedTargetId]);

  useEffect(() => {
    setSelectedUids([]);
    setSelectedLearnedMiracleId(null);
    setDiscardMode(false);
    setRedirectTargetId(null);
    setHoveredCard(null);
  }, [
    game.phase,
    game.turnNumber,
    game.currentPlayerId,
    game.pendingAction?.currentDefenderId,
    game.pendingAction?.bounceCount
  ]);

  useEffect(() => {
    if (selectedUids.length > 0 || selectedLearnedMiracleId !== null) {
      setHoveredCard(null);
    }
  }, [selectedUids.length, selectedLearnedMiracleId]);

  useEffect(() => {
    if (miniLogRef.current) {
      miniLogRef.current.scrollTop = miniLogRef.current.scrollHeight;
    }
  }, [game.log.length]);

  // Reset replay refs when a new match starts
  useEffect(() => {
    setVfxQueue([]);
    setActiveClash(null);
    setPillDeltas({});
    setSelectedUids([]);
    setSelectedLearnedMiracleId(null);
    setDiscardMode(false);
    setEndgameStage("none");
    setDeathReason("");
    prevAliveRef.current = me?.alive ?? null;
    prevFinishedRef.current = game.phase === "finished";
    prevHandUidsRef.current = null;
    prevStatsByPlayerRef.current = null;
    lastResolutionIdRef.current = game.lastResolution?.id ?? 0;
  }, [game.id]);

  // Snappy authentic godfield.net Resolution Replay tracking
  useEffect(() => {
    const res = game.lastResolution;
    if (!res) return;
    if (res.id === lastResolutionIdRef.current) return;
    lastResolutionIdRef.current = res.id;

    setActiveClash(res);
    const clearDelayMs = res.kind === "pray" || res.kind === "discard" ? 950 : 1550;
    const clearTimer = window.setTimeout(() => {
      setActiveClash((cur) => (cur?.id === res.id ? null : cur));
    }, clearDelayMs);

    return () => {
      window.clearTimeout(clearTimer);
    };
  }, [game.lastResolution]);

  // Clear Clash Replay immediately once player starts acting/defending
  useEffect(() => {
    if (
      game.pendingAction !== null ||
      game.pendingTradeBuy !== null ||
      selectedUids.length > 0 ||
      selectedLearnedMiracleId !== null ||
      discardMode
    ) {
      setActiveClash(null);
    }
  }, [
    game.pendingAction,
    game.pendingTradeBuy,
    selectedUids.length,
    selectedLearnedMiracleId,
    discardMode
  ]);

  // Floating stat deltas directly on player pills (-8 HP, +10 HP, -3 MP, +$15, etc.)
  useEffect(() => {
    if (prevStatsByPlayerRef.current === null) {
      const initial: Record<string, { hp: number; mp: number; yen: number }> = {};
      for (const p of game.players) {
        initial[p.id] = { hp: p.hp, mp: p.mp, yen: p.yen };
      }
      prevStatsByPlayerRef.current = initial;
      return;
    }

    const prevMap = prevStatsByPlayerRef.current;
    const nextMap: Record<string, { hp: number; mp: number; yen: number }> = {};
    const addedByPlayer: Record<string, PillDeltaChip[]> = {};
    const createdIds: number[] = [];

    for (const p of game.players) {
      nextMap[p.id] = { hp: p.hp, mp: p.mp, yen: p.yen };
      const old = prevMap[p.id];
      if (!old) continue;
      const chips: PillDeltaChip[] = [];
      const dHp = p.hp - old.hp;
      const dMp = p.mp - old.mp;
      const dYen = p.yen - old.yen;
      if (dHp !== 0) {
        const id = deltaSeqRef.current++;
        createdIds.push(id);
        chips.push({
          id,
          label: dHp > 0 ? `+${dHp} HP` : `${dHp} HP`,
          kind: dHp > 0 ? "hp-gain" : "hp-loss"
        });
      }
      if (dMp !== 0) {
        const id = deltaSeqRef.current++;
        createdIds.push(id);
        chips.push({
          id,
          label: dMp > 0 ? `+${dMp} MP` : `${dMp} MP`,
          kind: "mp-change"
        });
      }
      if (dYen !== 0) {
        const id = deltaSeqRef.current++;
        createdIds.push(id);
        chips.push({
          id,
          label: dYen > 0 ? `+$${dYen}` : `-$${Math.abs(dYen)}`,
          kind: "yen-change"
        });
      }
      if (chips.length > 0) addedByPlayer[p.id] = chips;
    }

    prevStatsByPlayerRef.current = nextMap;

    if (createdIds.length > 0) {
      const idSet = new Set(createdIds);
      setPillDeltas((prev) => {
        const merged = { ...prev };
        for (const [pid, chips] of Object.entries(addedByPlayer)) {
          merged[pid] = [...(merged[pid] ?? []), ...chips].slice(-4);
        }
        return merged;
      });
      const timer = window.setTimeout(() => {
        setPillDeltas((prev) => {
          const cleaned: Record<string, PillDeltaChip[]> = {};
          for (const [pid, chips] of Object.entries(prev)) {
            const kept = chips.filter((c) => !idSet.has(c.id));
            if (kept.length > 0) cleaned[pid] = kept;
          }
          return cleaned;
        });
      }, 1450);
      return () => window.clearTimeout(timer);
    }
  }, [game.players]);

  // Track newly drawn ("gifted") cards for slide-in animation
  const rawHand = me?.hand ?? [];
  useEffect(() => {
    const currentSet = new Set(rawHand.map((c) => c.uid));
    if (prevHandUidsRef.current === null) {
      prevHandUidsRef.current = currentSet;
      return;
    }
    const added = rawHand.filter((c) => !prevHandUidsRef.current!.has(c.uid)).map((c) => c.uid);
    prevHandUidsRef.current = currentSet;
    if (added.length > 0) {
      setGiftedUids((prev) => [...new Set([...prev, ...added])]);
      const timer = window.setTimeout(() => {
        setGiftedUids((prev) => prev.filter((uid) => !added.includes(uid)));
      }, 480);
      return () => window.clearTimeout(timer);
    }
  }, [rawHand]);

  // Sort hand identically to godfield.net
  const myHand = useMemo(() => {
    return [...rawHand].sort((a, b) => {
      const ra = getHandSortRank(registry.cardsById[a.cardId]);
      const rb = getHandSortRank(registry.cardsById[b.cardId]);
      if (ra !== rb) return ra - rb;
      return a.uid.localeCompare(b.uid);
    });
  }, [rawHand, registry]);

  const emptySlotCount = useMemo(() => {
    const targetSlots = myHand.length > 9 ? 18 : 9;
    return Math.max(0, targetSlots - myHand.length);
  }, [myHand.length]);

  // Combat VFX sequential queue, SFX, player pill flashes, screen shake & Performed Miracles
  useEffect(() => {
    const newEvents = game.log.filter((e) => e.id > lastEventIdRef.current);
    if (newEvents.length === 0) return;
    lastEventIdRef.current = newEvents[newEvents.length - 1].id;

    const queued: ActiveVfxPopup[] = [];
    let hasGuardianSummon = false;
    let lastSfx: Parameters<typeof playSfx>[0] | null = null;
    const flashes: Record<string, "hit" | "heal"> = {};
    let shouldShake = false;

    for (const ev of newEvents) {
      const data = ev.data ?? {};
      switch (ev.type) {
        case "miracle": {
          if (!lastSfx) lastSfx = "attack";
          break;
        }
        case "blocked":
          lastSfx = "block";
          queued.push({ id: ev.id, kind: "safe", side: "right", element: "none" });
          break;
        case "miss":
          lastSfx = "block";
          queued.push({ id: ev.id, kind: "miss", side: "right" });
          break;
        case "hit_confirmed":
          if (!lastSfx) lastSfx = "attack";
          queued.push({ id: ev.id, kind: "hit", side: "right" });
          break;
        case "damage": {
          lastSfx = "damage";
          shouldShake = true;
          const dmg = typeof data.finalDamage === "number" ? data.finalDamage : 0;
          const el = (data.element as Element | undefined) ?? "none";
          const defId = data.defenderId as string | undefined;
          if (defId) flashes[defId] = "hit";
          queued.push(
            el === "dark"
              ? { id: ev.id, kind: "dark_ko", value: 0, element: "dark", side: "right" }
              : { id: ev.id, kind: "damage", value: dmg, element: el, side: "right" }
          );
          break;
        }
        case "counter": {
          lastSfx = "damage";
          shouldShake = true;
          const atkId = data.attackerId as string | undefined;
          if (atkId) flashes[atkId] = "hit";
          queued.push({
            id: ev.id,
            kind: "damage",
            value: Number(data.amount ?? 0),
            element: "fire",
            side: "left"
          });
          break;
        }
        case "reflect": {
          lastSfx = "reflect";
          const bounceCount =
            typeof data.bounceCount === "number" ? data.bounceCount : undefined;
          queued.push({
            id: ev.id,
            kind: "reflect",
            element: "light",
            bounceCount,
            side: "center"
          });
          break;
        }
        case "ko": {
          lastSfx = "ko";
          shouldShake = true;
          const pid = data.playerId as string | undefined;
          if (pid) flashes[pid] = "hit";
          queued.push({ id: ev.id, kind: "ko", side: "center" });
          break;
        }
        case "heal": {
          if (!lastSfx) lastSfx = "heal";
          const pid = data.playerId as string | undefined;
          if (pid) flashes[pid] = "heal";
          if (!hasGuardianSummon) {
            queued.push({
              id: ev.id,
              kind: "heal_hp",
              value: Number(data.amount ?? 0),
              side: "left"
            });
          }
          break;
        }
        case "mp": {
          if (!lastSfx) lastSfx = "heal";
          const pid = data.playerId as string | undefined;
          if (pid) flashes[pid] = "heal";
          if (!hasGuardianSummon) {
            queued.push({
              id: ev.id,
              kind: "heal_mp",
              value: Number(data.amount ?? 0),
              side: "left"
            });
          }
          break;
        }
        case "yen": {
          if (!lastSfx) lastSfx = "heal";
          if (!hasGuardianSummon) {
            queued.push({
              id: ev.id,
              kind: "gain_yen",
              value: Number(data.amount ?? 0),
              side: "left"
            });
          }
          break;
        }
        case "cleanse":
          if (!lastSfx) lastSfx = "heal";
          if (!hasGuardianSummon) {
            queued.push({ id: ev.id, kind: "cleanse", side: "left" });
          }
          break;
        case "disease": {
          lastSfx = "curse";
          const stage = String(data.disease ?? "cold");
          const label = DISEASE_LABELS[stage as keyof typeof DISEASE_LABELS] ?? stage;
          queued.push({ id: ev.id, kind: "curse", curseKey: stage, label, side: "right" });
          break;
        }
        case "status": {
          if (typeof data.status !== "string") break;
          lastSfx = "curse";
          const st = String(data.status);
          const label = STATUS_LABELS[st as keyof typeof STATUS_LABELS] ?? st;
          queued.push({ id: ev.id, kind: "curse", curseKey: st, label, side: "right" });
          break;
        }
        case "phenomenon": {
          lastSfx = "phenomenon";
          shouldShake = true;
          const phenId = typeof data.phenomenonId === "string" ? data.phenomenonId : undefined;
          const phenDef = phenId ? registry.phenomenaById[phenId] : undefined;
          queued.push({
            id: ev.id,
            kind: "phenomenon",
            phenomenonId: phenId,
            phenomenonEffect: phenDef?.effect,
            label: phenDef ? `${phenDef.name}: ${phenDef.description}` : ev.message,
            side: "center"
          });
          break;
        }
        case "guardian_summon": {
          lastSfx = "guardian_summon";
          hasGuardianSummon = true;
          const gId = typeof data.guardianId === "string" ? data.guardianId : undefined;
          const pid = typeof data.playerId === "string" ? data.playerId : undefined;
          const guardianDef = gId ? registry.guardiansById[gId] : undefined;
          const owner = pid ? game.players.find((p) => p.id === pid) : undefined;
          if (pid) flashes[pid] = "heal";
          queued.push({
            id: ev.id,
            kind: "guardian_summon",
            guardianId: gId,
            guardianName: guardianDef?.name,
            guardianElement: guardianDef?.element ?? "light",
            ownerName: owner?.name,
            label: ev.message,
            sublabel: guardianDef?.description,
            side: "center"
          });
          break;
        }
        case "guardian": {
          lastSfx = "guardian";
          const gId = typeof data.guardianId === "string" ? data.guardianId : undefined;
          const guardianDef = gId ? registry.guardiansById[gId] : undefined;
          queued.push({
            id: ev.id,
            kind: "guardian",
            guardianId: gId,
            guardianName: guardianDef?.name,
            guardianElement: guardianDef?.element ?? "light",
            label: ev.message,
            side: "center"
          });
          break;
        }
        case "guardian_leave": {
          lastSfx = "curse";
          const gId = typeof data.guardianId === "string" ? data.guardianId : undefined;
          const guardianDef = gId ? registry.guardiansById[gId] : undefined;
          queued.push({
            id: ev.id,
            kind: "guardian_leave",
            guardianId: gId,
            guardianName: guardianDef?.name,
            label: ev.message,
            side: "center"
          });
          break;
        }
        case "devil": {
          const isBlessing = Boolean(data.isBlessing);
          lastSfx = isBlessing ? "heal" : "devil";
          if (!isBlessing) shouldShake = true;
          const devilId = typeof data.devilId === "string" ? data.devilId : undefined;
          const devilDef = devilId ? registry.devilsById[devilId] : undefined;
          queued.push({
            id: ev.id,
            kind: "devil",
            devilId,
            devilName: devilDef?.name,
            isBlessing,
            label: ev.message,
            side: "center"
          });
          break;
        }
        case "apocalypse":
          lastSfx = "boss_enrage";
          shouldShake = true;
          queued.push({ id: ev.id, kind: "devil", label: ev.message, side: "center" });
          break;
        case "boss_enrage":
          lastSfx = "boss_enrage";
          shouldShake = true;
          queued.push({ id: ev.id, kind: "boss_enrage", label: ev.message, side: "center" });
          break;
        case "game_end":
          // Victory/defeat fanfare is triggered precisely when WinnerFinaleOverlay starts
          break;
        case "attack":
          if (!lastSfx) lastSfx = "attack";
          break;
        case "pray":
          if (!lastSfx) lastSfx = "pray";
          break;
      }
    }

    if (lastSfx) playSfx(lastSfx);
    if (shouldShake) setShakeTick((n) => n + 1);
    if (Object.keys(flashes).length > 0) {
      setPillFlash(flashes);
      window.setTimeout(() => setPillFlash({}), 560);
    }
    if (queued.length > 0) {
      setVfxQueue((prev) => prev.concat(queued).slice(-4));
    }
  }, [game.log, selfId, registry.phenomenaById, registry.guardiansById, registry.devilsById, game.players]);

  const currentVfx = vfxQueue[0] ?? null;

  useEffect(() => {
    if (!currentVfx) return;
    const ms =
      currentVfx.kind === "guardian_summon" ||
      currentVfx.kind === "phenomenon" ||
      currentVfx.kind === "devil" ||
      currentVfx.kind === "boss_enrage"
        ? 2800
        : currentVfx.kind === "reflect" || currentVfx.kind === "guardian"
          ? 1950
          : 1250;
    const t = window.setTimeout(() => {
      setVfxQueue((prev) => prev.slice(1));
    }, ms);
    return () => window.clearTimeout(t);
  }, [currentVfx]);

  const selectedCards = useMemo(
    () =>
      selectedUids
        .map((uid) => {
          const inst = myHand.find((c) => c.uid === uid);
          const def = inst ? registry.cardsById[inst.cardId] : undefined;
          return inst && def ? { inst, def } : null;
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
    [selectedUids, myHand, registry]
  );

  const selectedDefs = useMemo(() => selectedCards.map((x) => x.def), [selectedCards]);
  const selectedLearnedMiracle = useMemo(
    () => (selectedLearnedMiracleId ? registry.cardsById[selectedLearnedMiracleId] ?? null : null),
    [selectedLearnedMiracleId, registry]
  );

  const isSellMode =
    isMyTurn &&
    !discardMode &&
    !selectedLearnedMiracle &&
    selectedCards[0]?.def.type === "trade" &&
    selectedCards[0].def.tradeKind === "sell";
  const isExchangeMode =
    isMyTurn &&
    !discardMode &&
    !selectedLearnedMiracle &&
    selectedCards[0]?.def.type === "trade" &&
    selectedCards[0].def.tradeKind === "exchange";
  const isBuyMode =
    isMyTurn &&
    !discardMode &&
    !selectedLearnedMiracle &&
    selectedCards[0]?.def.type === "trade" &&
    selectedCards[0].def.tradeKind === "buy";

  const exchangeCardUid = isExchangeMode ? selectedCards[0]?.inst.uid ?? null : null;
  useEffect(() => {
    if (exchangeCardUid && me) {
      setExHp(Math.max(1, me.hp));
      setExMp(Math.max(0, me.mp));
    }
  }, [exchangeCardUid, me?.hp, me?.mp]);

  const exTotal = me ? me.hp + me.mp + me.yen : 0;
  const exYen = exTotal - exHp - exMp;
  const exValid = isExchangeMode && exHp >= 1 && exMp >= 0 && exYen >= 0;

  const adjustExHp = (delta: number) => {
    const maxHp = Math.max(1, exTotal - exMp);
    setExHp((cur) => Math.max(1, Math.min(maxHp, cur + delta)));
  };
  const adjustExMp = (delta: number) => {
    const maxMp = Math.max(0, exTotal - exHp);
    setExMp((cur) => Math.max(0, Math.min(maxMp, cur + delta)));
  };

  const handleToggleDiscardMode = () => {
    if (!isMyTurn) return;
    playSfx("select");
    if (discardMode) {
      setDiscardMode(false);
      setSelectedUids([]);
    } else {
      setSelectedLearnedMiracleId(null);
      setSelectedUids([]);
      setDiscardMode(true);
    }
  };

  const handleSelectLearnedMiracle = (cardId: string) => {
    if (!isMyTurn) return;
    const def = registry.cardsById[cardId];
    if (!def || def.type !== "miracle") return;
    if (me?.statuses.includes("silence") || (me?.mp ?? 0) < def.mpCost) return;
    playSfx("select");
    setDiscardMode(false);
    setSelectedUids([]);
    setSelectedLearnedMiracleId((cur) => (cur === cardId ? null : cardId));
  };

  const unstageHandUid = (uid: string) => {
    playSfx("select");
    if (isSellMode) {
      if (selectedUids[0] === uid) {
        setSelectedUids([]);
      } else {
        setSelectedUids(selectedUids.filter((id) => id !== uid));
      }
      return;
    }
    const inst = myHand.find((c) => c.uid === uid);
    const def = inst ? registry.cardsById[inst.cardId] : undefined;
    if (def?.type === "weapon" && !def.plus) {
      const remaining = selectedUids.filter((id) => id !== uid);
      const stillHasPrimary = remaining.some((id) => {
        const ci = myHand.find((c) => c.uid === id);
        const cd = ci ? registry.cardsById[ci.cardId] : undefined;
        return cd?.type === "weapon" && !cd.plus;
      });
      setSelectedUids(stillHasPrimary ? remaining : []);
      return;
    }
    setSelectedUids(selectedUids.filter((id) => id !== uid));
  };

  const toggleCard = (uid: string) => {
    const inst = myHand.find((c) => c.uid === uid);
    if (!inst) return;
    const def = registry.cardsById[inst.cardId];
    if (!def) return;

    playSfx("select");

    if (isMyDefense && game.pendingAction) {
      if (selectedUids.includes(uid)) {
        setSelectedUids(selectedUids.filter((id) => id !== uid));
        return;
      }
      if (
        isAnyReflector(def) ||
        game.pendingAction.kind === "status_miracle" ||
        me?.statuses.includes("flash")
      ) {
        setSelectedUids([uid]);
        return;
      }
      const next = selectedUids.filter((id) => {
        const ci = myHand.find((c) => c.uid === id);
        const cd = ci ? registry.cardsById[ci.cardId] : undefined;
        return cd && !isAnyReflector(cd);
      });
      setSelectedUids([...next, uid]);
      return;
    }

    if (!isMyTurn) return;

    setSelectedLearnedMiracleId(null);

    if (discardMode) {
      setSelectedUids((cur) =>
        cur.includes(uid) ? cur.filter((id) => id !== uid) : [...cur, uid]
      );
      return;
    }

    if (isSellMode) {
      if (selectedUids[0] === uid) {
        setSelectedUids([]);
        return;
      }
      if (selectedUids[1] === uid) {
        setSelectedUids([selectedUids[0]]);
        return;
      }
      setSelectedUids([selectedUids[0], uid]);
      return;
    }

    if (selectedUids.includes(uid)) {
      unstageHandUid(uid);
      return;
    }

    if (def.type === "weapon") {
      const onlyWeapons = selectedCards.every((x) => x.def.type === "weapon");
      if (def.plus) {
        if (!onlyWeapons || !selectedCards.some((x) => x.def.type === "weapon" && !x.def.plus)) {
          return;
        }
        setSelectedUids([...selectedUids, uid]);
        return;
      }
      if (!onlyWeapons) {
        setSelectedUids([uid]);
        return;
      }
      const primaryCountSelected = selectedCards.filter((x) => !x.def.plus).length;
      const maxPrimary = me?.buffs.includes("adrenaline") ? 2 : 1;
      if (primaryCountSelected >= maxPrimary) {
        const keptPlus = selectedCards.filter((x) => x.def.plus).map((x) => x.inst.uid);
        const keptPrimaries =
          maxPrimary > 1
            ? selectedCards
                .filter((x) => !x.def.plus)
                .slice(-(maxPrimary - 1))
                .map((x) => x.inst.uid)
            : [];
        setSelectedUids([...keptPlus, ...keptPrimaries, uid]);
        return;
      }
      setSelectedUids([...selectedUids, uid]);
      return;
    }

    setSelectedUids([uid]);
  };

  const attackPreview = useMemo(() => {
    if (!isMyTurn || discardMode || selectedLearnedMiracle || selectedCards.length === 0) return null;
    if (!selectedCards.every((x) => x.def.type === "weapon")) return null;
    const power = selectedCards.reduce((sum, x) => sum + x.def.power, 0);
    const mpCost = selectedCards.reduce((sum, x) => sum + x.def.mpCost, 0);
    const element = combineAttackElements(selectedCards.map((x) => x.def.element));
    const accuracy = Math.min(...selectedCards.map((x) => x.def.accuracy ?? 100));
    const isAoe = selectedCards.some((x) => x.def.target === "all_enemies");
    return { power, mpCost, element, accuracy, isAoe };
  }, [isMyTurn, discardMode, selectedLearnedMiracle, selectedCards]);

  const defenseValidation = useMemo(() => {
    if (!isMyDefense || !game.pendingAction || !me) return null;
    return validateDefenseSelection(
      { ...me, hand: myHand },
      selectedUids,
      game.pendingAction,
      registry
    );
  }, [isMyDefense, game.pendingAction, me, myHand, selectedUids, registry]);

  const defensePower = useMemo(
    () => (isMyDefense ? selectedCards.reduce((sum, x) => sum + x.def.power, 0) : 0),
    [isMyDefense, selectedCards]
  );

  const selectedWeaponsMp = useMemo(
    () =>
      !discardMode && !selectedLearnedMiracle
        ? selectedCards
            .filter((x) => x.def.type === "weapon")
            .reduce((sum, x) => sum + x.def.mpCost, 0)
        : 0,
    [discardMode, selectedLearnedMiracle, selectedCards]
  );

  const hasPrimaryWeaponSelected = useMemo(
    () =>
      !discardMode &&
      !selectedLearnedMiracle &&
      selectedCards.some((x) => x.def.type === "weapon" && !x.def.plus),
    [discardMode, selectedLearnedMiracle, selectedCards]
  );

  const getAvailability = (
    def: CardDefinition,
    uid: string
  ): { enabled: boolean; reason?: string; hint?: "block" | "reflect" | null } => {
    if (isMyDefense && game.pendingAction) {
      if (def.type !== "armor") return { enabled: false };
      if (
        game.pendingAction.kind === "sell" ||
        game.pendingAction.kind === "buy" ||
        game.pendingAction.kind === "enemy_sundry"
      ) {
        return isReflectAll(def)
          ? { enabled: true, hint: "reflect" }
          : { enabled: false, reason: "Apenas Super Espelho" };
      }
      if (game.pendingAction.kind === "status_miracle") {
        if (isReflectAll(def) || isCrackedMirror(def)) return { enabled: true, hint: "reflect" };
        if (isBlockMiracle(def)) return { enabled: true, hint: "block" };
        return { enabled: false, reason: "Use Espelho ou Escudo do Céu" };
      }
      if (game.pendingAction.kind === "miracle" && isBlockMiracle(def)) {
        return { enabled: true, hint: "block" };
      }
      if (
        game.pendingAction.kind === "miracle" &&
        isBounceAttack(def) &&
        !isReflectAll(def) &&
        !isCrackedMirror(def)
      ) {
        return { enabled: false, reason: "Não reflete milagre" };
      }
      if (!canArmorBlockElement(def, game.pendingAction.element)) {
        return { enabled: false, reason: "Elemento incompatível" };
      }
      return {
        enabled: true,
        hint: isAnyReflector(def) ? "reflect" : null
      };
    }

    if (isMyTurn) {
      if (discardMode) return { enabled: true };
      if (isSellMode) {
        return {
          enabled: true,
          reason: uid === selectedUids[0] ? "Cancelar venda" : "Selecionar p/ vender"
        };
      }
      if (def.type === "armor") return { enabled: false, reason: "Apenas na defesa" };
      if (def.type === "weapon") {
        if (def.plus) {
          if (!hasPrimaryWeaponSelected) {
            return { enabled: false, reason: "Selecione uma arma principal primeiro" };
          }
          if (selectedUids.includes(uid)) return { enabled: true };
          if ((me?.mp ?? 0) < selectedWeaponsMp + def.mpCost) {
            return { enabled: false, reason: `Falta MP (${def.mpCost})` };
          }
          return { enabled: true };
        }
        if (def.mpCost > 0 && (me?.mp ?? 0) < def.mpCost) {
          return { enabled: false, reason: `Falta MP (${def.mpCost})` };
        }
        return { enabled: true };
      }
      if (def.type === "miracle") {
        if (me?.statuses.includes("silence")) return { enabled: false, reason: "Silenciado" };
        if ((me?.mp ?? 0) < def.mpCost) return { enabled: false, reason: `Falta MP (${def.mpCost})` };
        return { enabled: true };
      }
      if (def.type === "sundry") {
        const merc = def.triggers.find((t) => t.effect === "mercenary_guardian");
        const yenCost = merc ? Math.max(0, Number(merc.value ?? 10)) : 0;
        if (yenCost > 0 && (me?.yen ?? 0) < yenCost) {
          return { enabled: false, reason: `Falta ¥${yenCost}` };
        }
        return { enabled: true };
      }
      if (def.type === "trade" && def.tradeKind === "buy") {
        if (!aliveOpponents.some((o) => o.handCount > 0)) {
          return { enabled: false, reason: "Inimigos sem cartas" };
        }
      }
      return { enabled: true };
    }

    return { enabled: false };
  };

  const handleConfirmAction = () => {
    if (!isMyTurn) return;

    if (discardMode) {
      if (selectedUids.length === 0) return;
      onAction({ type: "discard_cards", cardUids: selectedUids });
      setSelectedUids([]);
      setDiscardMode(false);
      return;
    }

    if (selectedLearnedMiracle) {
      onAction({
        type: "play_miracle",
        miracleCardId: selectedLearnedMiracle.id,
        targetId:
          selectedLearnedMiracle.target === "single_enemy"
            ? selectedTargetId && aliveOpponents.some((o) => o.id === selectedTargetId)
              ? selectedTargetId
              : aliveOpponents[0]?.id
            : undefined
      });
      setSelectedLearnedMiracleId(null);
      return;
    }

    if (selectedCards.length === 0) {
      onAction({ type: "pray" });
      return;
    }

    const first = selectedCards[0];

    if (first.def.type === "weapon") {
      const targetId = selectedCards.some((x) => x.def.target === "all_enemies")
        ? undefined
        : selectedTargetId && aliveOpponents.some((o) => o.id === selectedTargetId)
          ? selectedTargetId
          : aliveOpponents[0]?.id;
      onAction({ type: "play_attack", cardUids: selectedUids, targetId });
      setSelectedUids([]);
      return;
    }

    if (first.def.type === "miracle") {
      onAction({
        type: "play_miracle",
        cardUid: first.inst.uid,
        targetId:
          first.def.target === "single_enemy"
            ? selectedTargetId && aliveOpponents.some((o) => o.id === selectedTargetId)
              ? selectedTargetId
              : aliveOpponents[0]?.id
            : undefined
      });
      setSelectedUids([]);
      return;
    }

    if (first.def.type === "sundry") {
      const targetId =
        first.def.target === "single_enemy"
          ? selectedTargetId && aliveOpponents.some((o) => o.id === selectedTargetId)
            ? selectedTargetId
            : aliveOpponents[0]?.id
          : first.def.target === "any_player"
            ? selectedTargetId && alivePlayers.some((p) => p.id === selectedTargetId)
              ? selectedTargetId
              : selfId
            : selfId;
      onAction({
        type: "play_sundry",
        cardUid: first.inst.uid,
        targetId
      });
      setSelectedUids([]);
      return;
    }

    if (first.def.type === "trade") {
      if (first.def.tradeKind === "buy") {
        const targetId =
          selectedTargetId && aliveOpponents.some((o) => o.id === selectedTargetId && o.handCount > 0)
            ? selectedTargetId
            : aliveOpponents.find((o) => o.handCount > 0)?.id;
        if (!targetId) return;
        onAction({
          type: "play_trade_buy",
          cardUid: first.inst.uid,
          targetId
        });
        setSelectedUids([]);
      } else if (first.def.tradeKind === "sell") {
        if (selectedCards.length < 2) return;
        const targetId = selectedTargetId ?? aliveOpponents[0]?.id;
        if (!targetId) return;
        onAction({
          type: "play_trade_sell",
          cardUid: selectedCards[0].inst.uid,
          offeredCardUid: selectedCards[1].inst.uid,
          targetId
        });
        setSelectedUids([]);
      } else if (first.def.tradeKind === "exchange") {
        if (!exValid) return;
        onAction({
          type: "play_trade_exchange",
          cardUid: first.inst.uid,
          hp: exHp,
          mp: exMp,
          yen: exYen
        });
        setSelectedUids([]);
      }
    }
  };

  const handleConfirmDefense = (takeDamage = false) => {
    if (!isMyDefense) return;
    const cardUids = takeDamage ? [] : selectedUids;
    const chosenRedirect =
      !takeDamage && selectedDefs.some(isAnyReflector)
        ? redirectTargetId ?? game.pendingAction?.sourceId
        : undefined;
    onAction({
      type: "defend",
      cardUids,
      redirectTargetId: chosenRedirect
    });
    setSelectedUids([]);
  };

  const pending = game.pendingAction;
  const pendingSource = pending ? game.players.find((p) => p.id === pending.sourceId) ?? null : null;
  const pendingDefender = pending
    ? game.players.find((p) => p.id === pending.currentDefenderId) ?? null
    : null;
  const buySeller = game.pendingTradeBuy
    ? game.players.find((p) => p.id === game.pendingTradeBuy!.sellerId) ?? null
    : null;
  const buyBuyer = game.pendingTradeBuy
    ? game.players.find((p) => p.id === game.pendingTradeBuy!.buyerId) ?? null
    : null;
  const revealedBuyCard = game.pendingTradeBuy?.revealedCardId
    ? registry.cardsById[game.pendingTradeBuy.revealedCardId] ?? null
    : null;
  const currentTurnPlayer = game.players.find((p) => p.id === game.currentPlayerId) ?? null;
  const winner = game.winnerId ? game.players.find((p) => p.id === game.winnerId) : null;

  const hasStagedAction =
    isMyTurn && (selectedDefs.length > 0 || selectedLearnedMiracle !== null || discardMode);

  const showClashReplay =
    !pending &&
    !game.pendingTradeBuy &&
    !hasStagedAction &&
    activeClash !== null &&
    game.phase !== "finished";

  const clashAttacker = showClashReplay
    ? game.players.find((p) => p.id === activeClash!.attackerId) ?? null
    : null;
  const clashSingleTarget =
    showClashReplay && activeClash!.defenderId
      ? game.players.find((p) => p.id === activeClash!.defenderId) ?? null
      : null;
  const clashTargetIds = showClashReplay ? activeClash!.targetIds ?? [] : [];
  const clashIsMultiTarget = clashTargetIds.length > 1;
  const clashIsSelfTarget =
    showClashReplay &&
    activeClash!.outcome === "effect" &&
    !clashIsMultiTarget &&
    (!activeClash!.defenderId || activeClash!.defenderId === activeClash!.attackerId);

  const activeStagedDef = selectedLearnedMiracle ?? selectedDefs[0] ?? null;
  const stagedNeedsEnemyTarget = Boolean(
    isMyTurn &&
      !discardMode &&
      activeStagedDef &&
      (activeStagedDef.target === "single_enemy" ||
        (activeStagedDef.type === "trade" &&
          (activeStagedDef.tradeKind === "buy" || activeStagedDef.tradeKind === "sell")))
  );
  const stagedNeedsAnyTarget = Boolean(
    isMyTurn && !discardMode && activeStagedDef?.type === "sundry" && activeStagedDef.target === "any_player"
  );

  const actorForPill = game.pendingTradeBuy
    ? buySeller
    : pending
      ? pendingSource
      : showClashReplay
        ? clashAttacker
        : currentTurnPlayer;
  const targetForPill = game.pendingTradeBuy
    ? buyBuyer
    : pending
      ? pendingDefender
      : showClashReplay
        ? !clashIsMultiTarget && !clashIsSelfTarget
          ? clashSingleTarget
          : null
        : stagedNeedsEnemyTarget || (stagedNeedsAnyTarget && selectedTargetId !== selfId)
          ? game.players.find((p) => p.id === selectedTargetId) ?? null
          : null;

  const clashAttackCards = showClashReplay
    ? activeClash!.attackCardIds.map((id) => registry.cardsById[id]).filter(Boolean)
    : [];
  const clashDefenseCards = showClashReplay
    ? activeClash!.defenseCardIds.map((id) => registry.cardsById[id]).filter(Boolean)
    : [];

  const attackFieldCards = pending
    ? pending.kind === "sell" && pending.offeredCardId
      ? [registry.cardsById[pending.offeredCardId]].filter(Boolean)
      : pending.cardIds.map((id) => registry.cardsById[id]).filter(Boolean)
    : [];

  const hasBots = room.members.some((m) => m.isBot);
  const apocalypseActive =
    game.apocalypseTurn !== null && game.turnNumber >= game.apocalypseTurn;

  const sellTargetName =
    aliveOpponents.find((o) => o.id === selectedTargetId)?.name ??
    aliveOpponents[0]?.name ??
    "Oponente";
  const offeredSellDef = isSellMode && selectedCards[1] ? selectedCards[1].def : null;

  const learnedMiracleCards = useMemo(
    () =>
      (me?.learnedMiracles ?? [])
        .map((id) => registry.cardsById[id])
        .filter((c): c is CardDefinition => Boolean(c && c.type === "miracle")),
    [me?.learnedMiracles, registry.cardsById]
  );

  const guideMessage = useMemo(() => {
    if (game.phase === "finished") return "Partida encerrada — veja as estatísticas e o placar acima.";
    if (isSpectator) return "Modo Espectador — acompanhe os duelos e envie mensagens no Oráculo.";
    if (isMyDefense && pending) {
      if (pending.kind === "sell") {
        return "Venda forçada! Use Super Espelho à direita ou clique em Pagar.";
      }
      if (pending.kind === "buy") {
        return "Alguém quer Comprar de você! Use Super Espelho ou clique em Perdoar.";
      }
      if (pending.kind === "enemy_sundry") {
        return "Item inimigo! Use Super Espelho para refletir ou clique em Perdoar.";
      }
      if (pending.kind === "status_miracle") {
        return "Milagre de efeito! Bloqueie com Escudo do Céu, reflita com Espelho ou clique em Perdoar.";
      }
      const elHint =
        pending.element !== "none"
          ? ELEMENT_COUNTER_HINT[pending.element]
          : "Clique nas armaduras brilhantes ou em Perdoar à direita";
      const flashNote = me?.statuses.includes("flash") ? " (Clarão: máx 1!)" : "";
      return `Defenda-se! ${elHint}${flashNote}`;
    }
    if (isMyBuyDecision && game.pendingTradeBuy) {
      return `Carta revelada por $${game.pendingTradeBuy.price}! Escolha Comprar ou Não Comprar abaixo.`;
    }
    if (isMyTurn) {
      if (discardMode) {
        return apocalypseActive
          ? "Oferendar: selecione cartas na mão e confirme (recebe novas cartas!)."
          : "Descartar: selecione 1+ cartas para descartar sem comprar novas.";
      }
      if (isSellMode) {
        return offeredSellDef
          ? `Vender ${offeredSellDef.name} ($${offeredSellDef.price}) para ${sellTargetName}! Clique no campo ou no botão.`
          : "Vender: agora clique em outra carta da mão para oferecer!";
      }
      if (isExchangeMode) {
        return "Trocar: ajuste HP, MP e $ no painel acima e confirme!";
      }
      if (selectedLearnedMiracle) {
        return `Milagre aprendido: <${selectedLearnedMiracle.name}> (${selectedLearnedMiracle.mpCost}MP). Clique no campo p/ lançar!`;
      }
      if (selectedDefs.length === 0) {
        return "Clique em uma carta (ou no campo/Rezar para comprar 1 carta).";
      }
      const first = selectedDefs[0];
      if (first.type === "weapon") {
        return "Combine com arma (+) ou clique no campo / barra ATK para atacar!";
      }
      if (first.target === "single_enemy" || isBuyMode) {
        return `Alvo: ${sellTargetName}. Clique no campo à esquerda ou no botão para confirmar!`;
      }
      return `Carta selecionada: ${first.name}. Clique no campo à esquerda ou no botão para usar!`;
    }
    if (showClashReplay && activeClash) {
      return activeClash.summary;
    }
    if (pending && pendingDefender) {
      return `Aguardando reação de ${pendingDefender.name}...`;
    }
    if (game.pendingTradeBuy && buyBuyer) {
      return `${buyBuyer.name} está decidindo a compra...`;
    }
    return `Turno de ${currentTurnPlayer?.name ?? "Oponente"}...`;
  }, [
    game.phase,
    isSpectator,
    isMyDefense,
    isMyBuyDecision,
    game.pendingTradeBuy,
    buyBuyer,
    isMyTurn,
    discardMode,
    apocalypseActive,
    isSellMode,
    offeredSellDef,
    isExchangeMode,
    isBuyMode,
    selectedLearnedMiracle,
    pending,
    pendingDefender,
    selectedDefs,
    me?.statuses,
    sellTargetName,
    showClashReplay,
    activeClash,
    currentTurnPlayer?.name
  ]);

  const activeAttackElement: Element =
    pending && pending.kind !== "sell" && pending.kind !== "buy"
      ? pending.element
      : !pending && isMyTurn && attackPreview
        ? attackPreview.element
        : "none";

  const inspectedCard =
    hoveredCard ??
    selectedLearnedMiracle ??
    selectedDefs[selectedDefs.length - 1] ??
    revealedBuyCard ??
    attackFieldCards[0] ??
    (myHand[0] ? registry.cardsById[myHand[0].cardId] : null);

  const hasReflectSelected = isMyDefense && selectedDefs.some(isAnyReflector);
  const hasBlockMiracleSelected =
    isMyDefense &&
    Boolean(
      pending &&
        (pending.kind === "miracle" || pending.kind === "status_miracle") &&
        selectedDefs.some(isBlockMiracle)
    );
  const isGreenDefenseConfirm =
    isMyDefense &&
    Boolean(
      pending &&
        selectedDefs.length > 0 &&
        defenseValidation?.ok &&
        (hasReflectSelected ||
          hasBlockMiracleSelected ||
          ((pending.kind === "attack" || pending.kind === "miracle") &&
            defensePower >= pending.power))
    );

  const modeLabel =
    game.mode === "boss"
      ? "Boss Raid"
      : game.mode === "teams"
        ? "Equipes"
        : room.members.some((m) => m.isBot)
          ? "Treinamento"
          : `Sala ${room.code}`;
  const selectedAnyTargetName =
    game.players.find((p) => p.id === selectedTargetId)?.name ?? me?.name ?? "Eu";

  const mvpPlayer = useMemo(() => {
    if (game.phase !== "finished") return null;
    let bestId: string | null = null;
    let bestScore = -1;
    for (const p of game.players) {
      if (p.isBoss) continue;
      const st = game.stats[p.id];
      if (!st) continue;
      const score = st.damageDealt + st.healingDone * 0.7 + st.kills * 15 + st.reflections * 6;
      if (score > bestScore) {
        bestScore = score;
        bestId = p.id;
      }
    }
    return bestId ? game.players.find((p) => p.id === bestId) ?? null : null;
  }, [game.phase, game.players, game.stats]);

  const victoryTitle =
    game.mode === "boss"
      ? game.winnerTeam === "blue"
        ? "Vitória da Raid!"
        : game.winnerTeam === "red"
          ? "Derrota para o Chefe!"
          : "Empate!"
      : game.mode === "teams"
        ? game.winnerTeam === "blue"
          ? "Equipe Azul Venceu!"
          : game.winnerTeam === "red"
            ? "Equipe Vermelha Venceu!"
            : "Empate!"
        : winner
          ? `${winner.name} Venceu!`
          : "Empate!";

  const isDraw =
    game.phase === "finished" &&
    (game.mode === "ffa" ? !game.winnerId : !game.winnerTeam);
  const isBossWin =
    game.phase === "finished" &&
    game.mode === "boss" &&
    game.winnerTeam === "red";
  const isSelfWinner =
    game.phase === "finished" &&
    !isSpectator &&
    (game.mode === "ffa"
      ? game.winnerId === selfId
      : game.winnerTeam !== null && me?.team === game.winnerTeam);
  const winningTeamNames =
    game.phase === "finished" && game.mode !== "ffa" && game.winnerTeam && !isBossWin
      ? game.players
          .filter((p) => p.team === game.winnerTeam && !p.isBoss)
          .map((p) => p.name)
      : [];

  // Detect player death (true -> false) and match completion transitions
  useEffect(() => {
    const currentlyFinished = game.phase === "finished";
    let justDied = false;

    if (!isSpectator && me) {
      if (prevAliveRef.current === null) {
        prevAliveRef.current = me.alive;
      } else if (prevAliveRef.current && !me.alive) {
        justDied = true;
        prevAliveRef.current = false;
        const koEvent = [...game.log]
          .reverse()
          .find((ev) => ev.type === "ko" && ev.data?.playerId === selfId);
        const rawReason = koEvent?.data?.reason;
        setDeathReason(
          typeof rawReason === "string" && rawReason.trim().length > 0
            ? rawReason
            : "Eliminado em combate"
        );
        setShakeTick((n) => n + 1);
        playSfx("death");
        setEndgameStage("death");
      } else {
        prevAliveRef.current = me.alive;
      }
    }

    if (currentlyFinished && !prevFinishedRef.current && !justDied) {
      setEndgameStage((cur) => (cur === "death" ? cur : "winner"));
    }
    prevFinishedRef.current = currentlyFinished;
  }, [game.phase, game.log, isSpectator, me?.alive, selfId]);

  // Auto-advance cinematic timers: death -> winner/none, winner -> summary
  useEffect(() => {
    if (endgameStage === "death") {
      const t = window.setTimeout(() => {
        setEndgameStage(game.phase === "finished" ? "winner" : "none");
      }, 2400);
      return () => window.clearTimeout(t);
    }
    if (endgameStage === "winner") {
      playSfx(isSelfWinner || isSpectator || isDraw ? "victory" : "defeat");
      const t = window.setTimeout(() => {
        setEndgameStage("summary");
      }, 3100);
      return () => window.clearTimeout(t);
    }
  }, [endgameStage, game.phase, isSelfWinner, isSpectator, isDraw]);

  const isEliminatedMidMatch =
    !isSpectator && Boolean(me && !me.alive) && game.phase !== "finished" && endgameStage === "none";

  const canConfirmLeft =
    isMyTurn &&
    (discardMode
      ? selectedUids.length > 0
      : isSellMode
        ? selectedCards.length >= 2
        : isExchangeMode
          ? exValid
          : true);

  return (
    <GodFieldChrome
      modeLabel={modeLabel}
      turnNumber={game.turnNumber}
      turnDeadlineAt={game.turnDeadlineAt}
      apocalypseActive={apocalypseActive}
      bgmTheme={bgmTheme}
      playerName={isSpectator ? "Espectador" : me?.name}
      showBack
      onBack={onLeave}
      isBibleOpen={isBibleOpen}
      onOpenBible={onOpenBible}
      onCloseBible={onCloseBible}
      bibleContent={bibleContent}
      showOracle
      chatMessages={chatMessages}
      floatingChats={floatingChats}
      onSendChat={onSendChat}
    >
      <div
        key={shakeTick > 0 ? `shake_${shakeTick}` : "playfield"}
        className={`gf-playfield ${apocalypseActive ? "apocalypse" : ""} ${amFogged ? "foggy" : ""} ${shakeTick > 0 ? "gf-shake" : ""}`}
      >
        <div className="gf-arena-zone">
          {/* Subtle elemental ambient vignette during active elemental attacks */}
          {pending && pending.kind !== "sell" && pending.kind !== "buy" && pending.element !== "none" && (
            <div className={`gf-el-stage-glow el-${pending.element}`} aria-hidden="true" />
          )}

          {/* Top-left Actor -> Target Pill Row */}
          {actorForPill && (
            <div className="gf-actor-bar">
              <div className="gf-actor-pill">
                <span className="gf-status-dot alive-turn" />
                <span style={{ color: getPlayerColor(actorForPill.id) }}>
                  {actorForPill.name}
                </span>
              </div>
              {targetForPill && (
                <>
                  <span className="gf-target-arrow">➜</span>
                  <div className="gf-actor-pill">
                    <span className="gf-status-dot" />
                    <span style={{ color: getPlayerColor(targetForPill.id) }}>
                      {targetForPill.name}
                    </span>
                  </div>
                </>
              )}
              {!targetForPill && showClashReplay && clashIsMultiTarget && (
                <>
                  <span className="gf-target-arrow">➜</span>
                  <div className="gf-actor-pill">
                    <span className="gf-status-dot" />
                    <span>Todos</span>
                  </div>
                </>
              )}
            </div>
          )}

          {/* LEFT 310x292 FIELD ZONE (Interactive confirm zone on your turn; read-only incoming card on defense) */}
          {pending && (
            <div className="gf-field-left gf-staged-enter">
              {pending.bounceCount > 0 && (
                <span className="gf-bounce-tag">Refletido ×{pending.bounceCount}</span>
              )}
              {pending.guardianId && attackFieldCards.length === 0 ? (
                <div className={`gf-detail-card gf-guardian-atk-card el-${pending.element}`}>
                  <div className="gf-detail-art">
                    <img
                      src={getGuardianArtUrl(pending.guardianId)}
                      alt={registry.guardiansById[pending.guardianId]?.name ?? "Guardião"}
                      className="gf-card-img"
                      draggable={false}
                    />
                  </div>
                  <div className="gf-detail-right">
                    <div className={`gf-detail-title el-${pending.element}`}>
                      {registry.guardiansById[pending.guardianId]?.name ?? "Guardião"}
                    </div>
                    <div className="gf-detail-body">
                      <div className="gf-detail-body-text">
                        <div className={`gf-detail-stat-row el-${pending.element}`}>
                          {pending.element !== "none" && (
                            <span className={`gf-el-square gf-el-sm ${getElementSquareClass(pending.element)}`}>
                              <ElementIcon element={pending.element} size={12} />
                            </span>
                          )}
                          <span>
                            {pending.accuracy < 100 ? `${pending.accuracy}% ` : ""}ATK{pending.power}
                          </span>
                        </div>
                        <div className="gf-detail-desc">
                          ✦ {pending.guardianMoveName ?? "Ataque Divino"}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                attackFieldCards.slice(0, 3).map((card, i) => (
                  <DetailCardBox
                    key={`${card.id}_${i}`}
                    card={card}
                    priceOverride={pending.kind === "sell" ? pending.price : undefined}
                    elementTint={activeAttackElement !== "none" ? activeAttackElement : undefined}
                  />
                ))
              )}
            </div>
          )}

          {/* Inline Comprar Reveal (no fullscreen dark modal!) */}
          {!pending && game.pendingTradeBuy && (
            <div className="gf-field-left gf-staged-enter">
              {isMyBuyDecision && revealedBuyCard ? (
                <DetailCardBox card={revealedBuyCard} priceOverride={game.pendingTradeBuy.price} />
              ) : (
                <div className="gf-inline-trade-card">
                  <strong>Comprar (${game.pendingTradeBuy.price})</strong>
                  <span>
                    {buyBuyer?.name ?? "Comprador"} revelou uma carta de {buySeller?.name ?? "Alvo"}.
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Interactive Left Stage Confirm Zone on your turn (godfield.net step_30 / step_146) */}
          {!pending && !game.pendingTradeBuy && isMyTurn && (
            <div
              role="button"
              tabIndex={0}
              className={`gf-stage-zone left ${hasStagedAction ? "has-cards" : "idle-ready"} ${
                canConfirmLeft ? "confirmable" : ""
              }`}
              onClick={() => canConfirmLeft && handleConfirmAction()}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && canConfirmLeft) {
                  e.preventDefault();
                  handleConfirmAction();
                }
              }}
              aria-label={
                hasStagedAction
                  ? "Confirmar ação selecionada"
                  : "Rezar e comprar 1 carta"
              }
            >
              {discardMode && (
                <>
                  <div className="gf-inline-trade-card discard-hdr">
                    <strong>{apocalypseActive ? "Oferendar (Apocalipse)" : "Descartar"}</strong>
                    <span>
                      {apocalypseActive
                        ? "Troca as cartas por novas!"
                        : "Remove cartas (não compra novas)"}
                    </span>
                  </div>
                  {selectedCards.slice(0, 2).map(({ inst, def }) => (
                    <div key={inst.uid} className="gf-staged-card-wrap">
                      <DetailCardBox card={def} />
                      <button
                        type="button"
                        className="gf-unstage-btn"
                        aria-label={`Remover ${def.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          unstageHandUid(inst.uid);
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  {selectedCards.length > 2 && (
                    <div className="gf-inline-more-chip">+{selectedCards.length - 2} carta(s)</div>
                  )}
                </>
              )}

              {!discardMode && isExchangeMode && me && selectedCards[0] && (
                <div
                  className="gf-inline-exchange"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="gf-inline-exchange-hdr">
                    <span>Trocar (Total {exTotal})</span>
                    <button
                      type="button"
                      className="gf-unstage-btn static"
                      aria-label="Cancelar Trocar"
                      onClick={() => setSelectedUids([])}
                    >
                      ✕
                    </button>
                  </div>
                  <div className="gf-ex-line">
                    <span className="gf-ex-lbl hp">HP</span>
                    <button type="button" className="gf-ex-step" onClick={() => adjustExHp(-10)}>-10</button>
                    <button type="button" className="gf-ex-step" onClick={() => adjustExHp(-1)}>-</button>
                    <strong className="gf-ex-val">{exHp}</strong>
                    <button type="button" className="gf-ex-step" onClick={() => adjustExHp(1)}>+</button>
                    <button type="button" className="gf-ex-step" onClick={() => adjustExHp(10)}>+10</button>
                  </div>
                  <div className="gf-ex-line">
                    <span className="gf-ex-lbl mp">MP</span>
                    <button type="button" className="gf-ex-step" onClick={() => adjustExMp(-10)}>-10</button>
                    <button type="button" className="gf-ex-step" onClick={() => adjustExMp(-1)}>-</button>
                    <strong className="gf-ex-val">{exMp}</strong>
                    <button type="button" className="gf-ex-step" onClick={() => adjustExMp(1)}>+</button>
                    <button type="button" className="gf-ex-step" onClick={() => adjustExMp(10)}>+10</button>
                  </div>
                  <div className="gf-ex-line">
                    <span className="gf-ex-lbl yen">$</span>
                    <div className="gf-ex-bar-wrap">
                      <div
                        className="gf-ex-bar-fill"
                        style={{
                          width: `${Math.max(0, Math.min(100, (exYen / Math.max(1, exTotal)) * 100))}%`
                        }}
                      />
                    </div>
                    <strong className="gf-ex-val">${exYen}</strong>
                  </div>
                  <div className="gf-ex-note">HP mín. 1 · Clique em Confirmar Troca abaixo</div>
                </div>
              )}

              {!discardMode && !isExchangeMode && selectedLearnedMiracle && (
                <div className="gf-staged-card-wrap">
                  <DetailCardBox card={selectedLearnedMiracle} />
                  <button
                    type="button"
                    className="gf-unstage-btn"
                    aria-label="Desmarcar milagre"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedLearnedMiracleId(null);
                    }}
                  >
                    ✕
                  </button>
                </div>
              )}

              {!discardMode && !isExchangeMode && !selectedLearnedMiracle && selectedCards.length > 0 && (
                <>
                  {selectedCards.slice(0, 3).map(({ inst, def }) => (
                    <div key={inst.uid} className="gf-staged-card-wrap">
                      <DetailCardBox
                        card={def}
                        elementTint={activeAttackElement !== "none" ? activeAttackElement : undefined}
                      />
                      <button
                        type="button"
                        className="gf-unstage-btn"
                        aria-label={`Desmarcar ${def.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          unstageHandUid(inst.uid);
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  {isSellMode && selectedCards.length < 2 && (
                    <div className="gf-inline-trade-card">
                      <strong>+ Escolha 1 carta na mão</strong>
                      <span>Clique na carta que deseja vender para {sellTargetName}.</span>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* RIGHT 310x292 DEFENSE CONFIRM ZONE (authentic godfield.net step_157!) */}
          {isMyDefense && pending && (
            <div
              role="button"
              tabIndex={0}
              className={`gf-stage-zone right ${selectedCards.length > 0 ? "has-cards" : "idle-forgive"} confirmable`}
              onClick={() => {
                if (selectedCards.length === 0) {
                  handleConfirmDefense(true);
                } else if (!defenseValidation || defenseValidation.ok) {
                  handleConfirmDefense(false);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  if (selectedCards.length === 0) {
                    handleConfirmDefense(true);
                  } else if (!defenseValidation || defenseValidation.ok) {
                    handleConfirmDefense(false);
                  }
                }
              }}
              aria-label={selectedCards.length === 0 ? "Perdoar" : "Confirmar defesa"}
            >
              {selectedCards.slice(0, 3).map(({ inst, def }) => (
                <div key={inst.uid} className="gf-staged-card-wrap">
                  <DetailCardBox card={def} />
                  <button
                    type="button"
                    className="gf-unstage-btn"
                    aria-label={`Desmarcar ${def.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      unstageHandUid(inst.uid);
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Redirect picker when reflecting in 3+ player match */}
          {hasReflectSelected && aliveOpponents.length > 1 && pending && (
            <div className="gf-redirect-row">
              <span>Refletir para:</span>
              {aliveOpponents.map((opp) => (
                <button
                  key={opp.id}
                  type="button"
                  className={`gf-redirect-btn ${
                    (redirectTargetId ?? pending.sourceId) === opp.id ? "active" : ""
                  }`}
                  onClick={() => setRedirectTargetId(opp.id)}
                >
                  {opp.name}
                </button>
              ))}
            </div>
          )}

          {/* Authentic crisp Resolution Display (no fake "Sem Defesa" boxes; VFX popups sit directly over cards!) */}
          {showClashReplay && activeClash && (
            <>
              {activeClash.outcome === "pray" || activeClash.kind === "discard" ? (
                <div key={`pray_${activeClash.id}`} className="gf-pray-replay-pill">
                  <span>{activeClash.kind === "discard" ? "🗑" : "🙏"}</span>
                  <span>{activeClash.summary}</span>
                  {activeClash.effectBadges?.map((b, i) => (
                    <span key={i} className="gf-effect-badge">
                      {b}
                    </span>
                  ))}
                </div>
              ) : (
                <>
                  <div key={`cl_l_${activeClash.id}`} className="gf-field-left gf-clash-left">
                    {activeClash.guardianId && clashAttackCards.length === 0 ? (
                      <div className={`gf-detail-card gf-guardian-atk-card el-${activeClash.attackElement}`}>
                        <div className="gf-detail-art">
                          <img
                            src={getGuardianArtUrl(activeClash.guardianId)}
                            alt={registry.guardiansById[activeClash.guardianId]?.name ?? "Guardião"}
                            className="gf-card-img"
                            draggable={false}
                          />
                        </div>
                        <div className="gf-detail-right">
                          <div className={`gf-detail-title el-${activeClash.attackElement}`}>
                            {registry.guardiansById[activeClash.guardianId]?.name ?? "Guardião"}
                          </div>
                          <div className="gf-detail-body">
                            <div className="gf-detail-body-text">
                              <div className={`gf-detail-stat-row el-${activeClash.attackElement}`}>
                                <span>ATK{activeClash.attackPower}</span>
                              </div>
                              <div className="gf-detail-desc">
                                ✦ {activeClash.guardianMoveName ?? "Ataque Divino"}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      clashAttackCards.slice(0, 3).map((card, i) => (
                        <DetailCardBox
                          key={`${card.id}_${i}`}
                          card={card}
                          priceOverride={
                            activeClash.kind === "sell" || activeClash.kind === "buy"
                              ? activeClash.attackPower
                              : undefined
                          }
                          elementTint={
                            activeClash.attackElement !== "none" && activeClash.attackPower > 0
                              ? activeClash.attackElement
                              : undefined
                          }
                        />
                      ))
                    )}
                  </div>

                  {clashDefenseCards.length > 0 && (
                    <div key={`cl_r_${activeClash.id}`} className="gf-field-right gf-clash-right">
                      {clashDefenseCards.slice(0, 3).map((card, i) => (
                        <DetailCardBox key={`${card.id}_${i}`} card={card} />
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {/* Combat VFX & Authentic God Field Popups Layer (never suppressed!) */}
          {game.phase !== "finished" && endgameStage !== "death" && endgameStage !== "winner" && (
            <BattleVfxLayer popup={currentVfx} />
          )}

          {/* Victory & Match Stats Summary */}
          {game.phase === "finished" && endgameStage === "summary" && (
            <div className="gf-victory-box wide">
              <h2>{victoryTitle}</h2>
              <div className="gf-victory-meta">
                <span>Encerrada em G.F.{game.turnNumber}</span>
                {mvpPlayer && <span className="gf-mvp-badge">★ MVP: {mvpPlayer.name}</span>}
              </div>

              <div className="gf-stats-table-wrap">
                <table className="gf-stats-table">
                  <thead>
                    <tr>
                      <th>Profeta</th>
                      <th>Dano</th>
                      <th>Maior</th>
                      <th>Curas</th>
                      <th>Refl.</th>
                      <th>KOs</th>
                    </tr>
                  </thead>
                  <tbody>
                    {game.players.map((p) => {
                      const st = game.stats[p.id];
                      return (
                        <tr key={p.id}>
                          <td style={{ fontWeight: 800, color: p.isBoss ? "#991b1b" : getPlayerColor(p.id) }}>
                            {p.isBoss ? "👑 " : ""}
                            {p.name}
                          </td>
                          <td>{st?.damageDealt ?? 0}</td>
                          <td>{st?.biggestHit ?? 0}</td>
                          <td>{st?.healingDone ?? 0}</td>
                          <td>{st?.reflections ?? 0}</td>
                          <td>{st?.kills ?? 0}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {room.scoreboard.length > 0 && (
                <div className="gf-scoreboard-strip" style={{ marginBottom: 12 }}>
                  <strong>Placar:</strong>
                  {room.scoreboard.slice(0, 4).map((e) => (
                    <span key={e.name} className="gf-score-chip">
                      {e.name}: {e.wins}V/{e.gamesPlayed}J
                    </span>
                  ))}
                </div>
              )}

              <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                {isHost && (
                  <>
                    <button type="button" className="gf-btn gf-btn-primary" onClick={onRestart}>
                      Revanche Rápida
                    </button>
                    <button type="button" className="gf-btn" onClick={onReturnToLobby}>
                      Voltar ao Lobby
                    </button>
                  </>
                )}
                <button type="button" className="gf-btn" onClick={() => setEndgameStage("winner")}>
                  🎬 Rever Coroação
                </button>
                <button type="button" className="gf-btn" onClick={onLeave}>
                  Sair
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Contextual Guide Strip + Live Host Speed Toggle */}
        {game.phase !== "finished" && endgameStage !== "death" && endgameStage !== "winner" && (
          <div className="gf-guide-strip">
            <span className="gf-guide-text">{guideMessage}</span>
            {isHost && hasBots && (
              <div className="gf-speed-group" aria-label="Velocidade da CPU">
                {SPEED_CHIPS.map((sc) => (
                  <button
                    key={sc.key}
                    type="button"
                    title={sc.title}
                    className={`gf-speed-chip ${room.botSpeed === sc.key ? "active" : ""}`}
                    onClick={() => onUpdateRoomSettings({ botSpeed: sc.key })}
                  >
                    {sc.icon}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Action Row at y=358 above hand divider */}
        <div className={`gf-action-row ${discardMode ? "is-discard-mode" : ""}`}>
          {/* Your turn: Pray */}
          {game.phase === "turn_action" && isMyTurn && !hasStagedAction && (
            <button
              type="button"
              className={`gf-pray-btn ${apocalypseActive ? "apocalypse" : ""}`}
              onClick={() => onAction({ type: "pray" })}
            >
              {apocalypseActive ? "Rezar (⚠ Demônios!)" : "Rezar"}
            </button>
          )}

          {/* Your turn: Discard / Offer / Attack / Miracle / Sundry / Trade */}
          {game.phase === "turn_action" && isMyTurn && hasStagedAction && (
            <>
              <button
                type="button"
                className={`gf-power-pill interactive ${
                  discardMode
                    ? "danger"
                    : attackPreview
                      ? attackPreview.element !== "none"
                        ? `el-${attackPreview.element}`
                        : ""
                      : "use-label"
                }`}
                disabled={!canConfirmLeft}
                onClick={handleConfirmAction}
              >
                {discardMode ? (
                  <span className="gf-pill-text">
                    {apocalypseActive
                      ? `Oferendar (${selectedUids.length})`
                      : `Descartar (${selectedUids.length})`}
                  </span>
                ) : attackPreview ? (
                  <>
                    {attackPreview.element !== "none" && (
                      <span className={`gf-el-square gf-el-sm ${getElementSquareClass(attackPreview.element)}`}>
                        <ElementIcon element={attackPreview.element} size={12} />
                      </span>
                    )}
                    <span className="gf-pill-text">
                      {attackPreview.accuracy < 100 ? `${attackPreview.accuracy}%` : ""}
                      ATK{attackPreview.power}
                      {attackPreview.mpCost > 0 ? ` (${attackPreview.mpCost}MP)` : ""}
                    </span>
                  </>
                ) : isSellMode ? (
                  <span className="gf-pill-text">
                    {offeredSellDef
                      ? `Vender ($${offeredSellDef.price})`
                      : "Escolha 2ª carta"}
                  </span>
                ) : isExchangeMode ? (
                  <span className="gf-pill-text">Confirmar Troca</span>
                ) : selectedLearnedMiracle ? (
                  <span className="gf-pill-text">{`Usar <${selectedLearnedMiracle.name}>`}</span>
                ) : (
                  <span className="gf-pill-text">{`Usar ${selectedDefs[0]?.name ?? ""}`}</span>
                )}
              </button>
              {!discardMode &&
                !selectedLearnedMiracle &&
                selectedDefs[0]?.type === "sundry" &&
                selectedDefs[0].target === "any_player" &&
                alivePlayers.length > 1 && (
                  <button
                    type="button"
                    className="gf-target-toggle-btn"
                    onClick={() => {
                      const idx = alivePlayers.findIndex((p) => p.id === selectedTargetId);
                      const next = alivePlayers[(idx + 1) % alivePlayers.length];
                      setSelectedTargetId(next.id);
                    }}
                    title="Alternar alvo do item"
                  >
                    Alvo: {selectedTargetId === selfId ? "Eu" : selectedAnyTargetName}
                  </button>
                )}
              <button
                type="button"
                className={`gf-cancel-btn ${
                  discardMode || isExchangeMode || isSellMode ? "mobile-keep" : ""
                } ${
                  !discardMode &&
                  !selectedLearnedMiracle &&
                  selectedDefs[0]?.type === "sundry" &&
                  selectedDefs[0].target === "any_player" &&
                  alivePlayers.length > 1
                    ? "has-target-toggle"
                    : ""
                }`}
                onClick={() => {
                  setSelectedUids([]);
                  setSelectedLearnedMiracleId(null);
                  setDiscardMode(false);
                }}
              >
                Cancelar
              </button>
            </>
          )}

          {/* Inline Comprar Decision Buttons (replaces TradeBuyModal!) */}
          {isMyBuyDecision && game.pendingTradeBuy && me && (
            <>
              <button
                type="button"
                className="gf-power-pill green-confirm interactive"
                disabled={me.yen < game.pendingTradeBuy.price}
                onClick={() => onAction({ type: "resolve_trade_buy", accept: true })}
              >
                <span className="gf-pill-text">
                  {`Comprar ($${game.pendingTradeBuy.price})`}
                </span>
              </button>
              <button
                type="button"
                className="gf-power-pill right forgive interactive"
                onClick={() => onAction({ type: "resolve_trade_buy", accept: false })}
              >
                <span className="gf-pill-text">Não Comprar</span>
              </button>
            </>
          )}

          {/* Defense Phase: Left pill is ALWAYS read-only incoming card stat! Right pill is Forgive (red) or DEF / Block / Reflect */}
          {pending && (
            <div
              className={`gf-power-pill read-only ${
                pending.element !== "none" && pending.kind !== "sell" && pending.kind !== "buy"
                  ? `el-${pending.element}`
                  : ""
              }`}
            >
              {pending.element !== "none" && pending.kind !== "sell" && pending.kind !== "buy" && (
                <span className={`gf-el-square gf-el-sm ${getElementSquareClass(pending.element)}`}>
                  <ElementIcon element={pending.element} size={12} />
                </span>
              )}
              <span className="gf-pill-text">{getPendingActionLabel(pending, registry)}</span>
            </div>
          )}

          {isMyDefense && pending && selectedDefs.length === 0 && (
            <button
              type="button"
              className="gf-power-pill right forgive interactive"
              onClick={() => handleConfirmDefense(true)}
            >
              <span className="gf-pill-text">
                {pending.kind === "sell" ? `Pagar $${pending.price}` : "Perdoar"}
              </span>
            </button>
          )}

          {isMyDefense && pending && selectedDefs.length > 0 && (
            <button
              type="button"
              className={`gf-power-pill right interactive ${
                defenseValidation && !defenseValidation.ok
                  ? "disabled-hint"
                  : isGreenDefenseConfirm
                    ? "green-confirm"
                    : ""
              }`}
              disabled={Boolean(defenseValidation && !defenseValidation.ok)}
              onClick={() => handleConfirmDefense(false)}
            >
              <span className="gf-pill-text">
                {defenseValidation && !defenseValidation.ok
                  ? defenseValidation.error
                  : hasReflectSelected
                    ? "Refletir!"
                    : hasBlockMiracleSelected
                      ? "Bloquear"
                      : isGreenDefenseConfirm
                        ? `Bloquear · DEF${defensePower}`
                        : `DEF${defensePower}`}
              </span>
            </button>
          )}

          {/* Resolution replay read-only ATK / DEF pills (authentic godfield.net step_200!) */}
          {showClashReplay && activeClash && activeClash.outcome !== "pray" && activeClash.kind !== "discard" && (
            <>
              {activeClash.attackPower > 0 && (
                <div
                  className={`gf-power-pill read-only ${
                    activeClash.attackElement !== "none" ? `el-${activeClash.attackElement}` : ""
                  }`}
                >
                  <span className="gf-pill-text">
                    {activeClash.kind === "sell"
                      ? `Venda $${activeClash.attackPower}`
                      : activeClash.kind === "buy"
                        ? `Compra $${activeClash.attackPower}`
                        : `ATK${activeClash.attackPower}`}
                  </span>
                </div>
              )}
              {clashDefenseCards.length > 0 && (
                <div className="gf-power-pill right read-only">
                  <span className="gf-pill-text">
                    {activeClash.outcome === "reflect"
                      ? "Refletido!"
                      : `DEF${activeClash.defensePower}`}
                  </span>
                </div>
              )}
            </>
          )}

          {/* Performed Miracles / Chronicle Button */}
          <button
            type="button"
            className="gf-history-btn"
            onClick={() => setShowLogModal(true)}
            title="Milagres & Crônica"
          >
            <span>☼</span>
            <span>Milagres & Crônica</span>
          </button>

          {/* Official God Field Discard / Offer Tile (PC: x=666, y=340; Mobile: above right edge of green bar) */}
          {isMyTurn && !isSpectator && me && myHand.length > 0 && game.phase === "turn_action" && (
            <button
              type="button"
              className={`gf-discard-tile ${discardMode ? "active" : ""} ${
                apocalypseActive ? "apocalypse" : ""
              }`}
              onClick={handleToggleDiscardMode}
              title={
                apocalypseActive
                  ? "Oferendar: descarte cartas e compre novas no Apocalipse!"
                  : "Descartar: descarte cartas indesejadas sem comprar novas"
              }
            >
              <span className="gf-discard-icon" aria-hidden="true">
                <span />
                <span />
              </span>
              <span className="gf-discard-lbl">
                {apocalypseActive ? "Oferendar" : "Descartar"}
              </span>
            </button>
          )}
        </div>

        {/* Horizontal #008f6f Divider above hand */}
        <div className="gf-hand-divider" />

        {/* Right Column: Player Status Pills */}
        <div className="gf-players-col">
          {game.players.map((p) => {
            const isSelf = p.id === selfId;
            const isAlly = Boolean(me && areAllies(game, me, p));
            const selectedIsAnySundry =
              !discardMode &&
              !selectedLearnedMiracle &&
              selectedDefs[0]?.type === "sundry" &&
              selectedDefs[0]?.target === "any_player";
            const clickable =
              isMyTurn && !discardMode && p.alive && (selectedIsAnySundry ? true : !isAlly);
            const maskedByFog = amFogged && !isAlly && p.alive;
            const isTargeted =
              (p.id === selectedTargetId && isMyTurn && !discardMode && (!isSelf || selectedIsAnySundry)) ||
              pending?.currentDefenderId === p.id;
            const guardian = p.guardianId ? registry.guardiansById[p.guardianId] : null;
            const flash = pillFlash[p.id];
            const bossPct =
              p.isBoss && p.bossMaxHp
                ? Math.max(0, Math.min(100, (p.hp / p.bossMaxHp) * 100))
                : 0;

            return (
              <div key={p.id} className="gf-player-slot">
                {pillDeltas[p.id] && pillDeltas[p.id].length > 0 && (
                  <div className="gf-pill-deltas" aria-hidden="true">
                    {pillDeltas[p.id].map((chip) => (
                      <span key={chip.id} className={`gf-pill-delta ${chip.kind}`}>
                        {chip.label}
                      </span>
                    ))}
                  </div>
                )}
                <div className="gf-player-pill-row">
                  <button
                    type="button"
                    disabled={!clickable}
                    className={[
                      "gf-player-pill",
                      p.isBoss ? "boss-pill" : "",
                      game.mode !== "ffa" && p.team ? `team-${p.team}` : "",
                      clickable ? "clickable" : "",
                      maskedByFog ? "masked-fog" : "",
                      game.currentPlayerId === p.id && !maskedByFog ? "active-turn" : "",
                      isTargeted ? "targeted" : "",
                      !p.alive ? "dead" : "",
                      flash === "hit" ? "hit-flash" : "",
                      flash === "heal" ? "heal-flash" : ""
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onClick={() => clickable && setSelectedTargetId(p.id)}
                    style={{ opacity: p.alive ? 1 : 0.45, cursor: clickable ? "pointer" : "default" }}
                    title={maskedByFog ? "Oculto pela Névoa!" : undefined}
                  >
                    {!maskedByFog && (
                      <>
                        <span
                          className={`gf-status-dot ${
                            !p.alive
                              ? "dead"
                              : p.disease
                                ? "disease"
                                : game.currentPlayerId === p.id
                                  ? "alive-turn"
                                  : ""
                          }`}
                        />
                        <span
                          className="gf-pill-name"
                          style={{ color: p.isBoss ? "#991b1b" : getPlayerColor(p.id) }}
                        >
                          {p.isBoss ? "👑 " : ""}
                          {p.name}
                        </span>
                        <div className="gf-pill-stats">
                          <span>
                            <span className="gf-stat-lbl">HP</span>
                            <span className={`gf-stat-val ${p.hp <= 10 ? "low" : ""}`}>{p.hp}</span>
                          </span>
                          <span>
                            <span className="gf-stat-lbl">MP</span>
                            <span className="gf-stat-val">{p.mp}</span>
                          </span>
                          <span>
                            <span className="gf-stat-lbl">$</span>
                            <span className="gf-stat-val">{p.yen}</span>
                          </span>
                        </div>
                      </>
                    )}
                  </button>
                  {guardian && !maskedByFog && (
                    <div
                      className="gf-mobile-guardian-avatar"
                      title={`${guardian.name}: ${guardian.description}`}
                    >
                      <img src={getGuardianArtUrl(guardian.id)} alt={guardian.name} draggable={false} />
                    </div>
                  )}
                </div>
                {p.isBoss && !maskedByFog && p.bossMaxHp && (
                  <div className="gf-boss-hp-bar" aria-label="Vida do Chefe">
                    <div
                      className={`gf-boss-hp-fill phase-${p.bossPhase ?? 1}`}
                      style={{ width: `${bossPct}%` }}
                    />
                  </div>
                )}
                {!maskedByFog &&
                  (guardian ||
                    p.disease ||
                    p.statuses.length > 0 ||
                    p.buffs.length > 0 ||
                    p.isBoss ||
                    (game.mode === "teams" && p.team) ||
                    !isSelf) && (
                    <div className="gf-pill-tags">
                      {p.isBoss && (
                        <span className={`gf-mini-tag boss-phase phase-${p.bossPhase ?? 1}`}>
                          CHEFE · FASE {p.bossPhase ?? 1}
                        </span>
                      )}
                      {game.mode === "teams" && p.team && (
                        <span className={`gf-team-badge ${p.team}`}>
                          {p.team === "blue" ? "Azul" : "Verm."}
                        </span>
                      )}
                      {!isSelf && <span className="gf-mini-tag">{p.handCount} cartas</span>}
                      {guardian && (
                        <span className="gf-mini-tag guardian" title={guardian.description}>
                          <img
                            className="gf-guardian-mini-avatar"
                            src={getGuardianArtUrl(guardian.id)}
                            alt=""
                            draggable={false}
                          />
                          {guardian.name}
                        </span>
                      )}
                      {p.buffs.includes("adrenaline") && (
                        <span className="gf-mini-tag buff">Adrenalina</span>
                      )}
                      {p.disease && (
                        <span className="gf-mini-tag disease" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <span
                            className="gf-pill-curse-mini"
                            style={{ background: CURSE_MINI_BG[p.disease] }}
                          />
                          {DISEASE_LABELS[p.disease]}
                        </span>
                      )}
                      {p.statuses.map((s) => (
                        <span key={s} className="gf-mini-tag status" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <span
                            className="gf-pill-curse-mini"
                            style={{ background: CURSE_MINI_BG[s] }}
                          />
                          {STATUS_LABELS[s]}
                        </span>
                      ))}
                    </div>
                  )}
              </div>
            );
          })}
        </div>

        {/* Bottom-Right Card Detail Box + Permanent Learned Miracles Tray + Compact Combat Log */}
        <div className="gf-right-bottom-panel">
          <div className="gf-inspector-slot">
            {inspectedCard && (
              <>
                <DetailCardBox card={inspectedCard} />
                {selectedUids.length === 0 && !selectedLearnedMiracle && (
                  <button
                    type="button"
                    className="gf-mobile-inspect-close"
                    onClick={() => setHoveredCard(null)}
                    aria-label="Fechar detalhes da carta"
                  >
                    ✕
                  </button>
                )}
              </>
            )}
          </div>

          <div className="gf-mobile-miracles-row">
            <button
              type="button"
              className="gf-mobile-miracles-btn"
              onClick={() => setShowLogModal(true)}
            >
              <span className="gf-miracles-sun" aria-hidden="true">☼</span>
              <span>Milagres Realizados</span>
            </button>
            {isHost && hasBots && (
              <button
                type="button"
                className="gf-mobile-speed-btn"
                onClick={() => {
                  const order: BotSpeed[] = ["calm", "normal", "fast"];
                  const next = order[(order.indexOf(room.botSpeed) + 1) % order.length];
                  onUpdateRoomSettings({ botSpeed: next });
                }}
                title="Alterar velocidade da CPU"
                aria-label="Alterar velocidade da CPU"
              >
                {SPEED_CHIPS.find((s) => s.key === room.botSpeed)?.icon ?? "▶"}
              </button>
            )}
          </div>

          {!isSpectator && learnedMiracleCards.length > 0 && (
            <div className="gf-performed-tray" aria-label="Milagres Realizados">
              <div className="gf-performed-tray-lbl">✦ Milagres ({learnedMiracleCards.length}/6)</div>
              <div className="gf-performed-tray-row">
                {learnedMiracleCards.map((card) => {
                  const silenced = Boolean(me?.statuses.includes("silence"));
                  const lowMp = (me?.mp ?? 0) < card.mpCost;
                  const canCast = isMyTurn && !silenced && !lowMp;
                  const reason = !isMyTurn
                    ? "Aguarde seu turno"
                    : silenced
                      ? "Silenciado"
                      : lowMp
                        ? `Falta MP (${card.mpCost})`
                        : undefined;
                  return (
                    <PerformedMiracleBadge
                      key={card.id}
                      card={card}
                      selected={selectedLearnedMiracleId === card.id}
                      disabled={!canCast}
                      disabledReason={reason}
                      onClick={() => handleSelectLearnedMiracle(card.id)}
                      onHover={setHoveredCard}
                    />
                  );
                })}
              </div>
            </div>
          )}

          <div className="gf-mini-log" ref={miniLogRef}>
            {game.log.slice(-14).map((ev) => (
              <div key={ev.id} className={`gf-mini-log-entry ${ev.type}`}>
                <strong>{ev.turn}:</strong> {ev.message}
              </div>
            ))}
          </div>
        </div>

        {/* Bottom-Left Hand Grid (or Spectator / Eliminated Bar) */}
        {isSpectator ? (
          <div className="gf-spectator-bar">
            <span>👁 Modo Espectador — Assistindo a Batalha</span>
            <small>Use o Oráculo abaixo para conversar com os profetas!</small>
          </div>
        ) : isEliminatedMidMatch ? (
          <div className="gf-eliminated-bar">
            <span>💀 Você foi eliminado — Assistindo o restante da batalha</span>
            <small>Aguarde o desfecho ou use o Oráculo abaixo para conversar.</small>
          </div>
        ) : (
          <div className={`gf-hand-grid ${isMyDefense ? "is-defense" : ""} ${discardMode ? "is-discard" : ""}`}>
            {myHand.map((inst) => {
              const def = registry.cardsById[inst.cardId];
              if (!def) return null;
              const avail = getAvailability(def, inst.uid);
              return (
                <HandCardTile
                  key={inst.uid}
                  card={def}
                  selected={selectedUids.includes(inst.uid)}
                  disabled={!avail.enabled}
                  disabledReason={avail.reason}
                  showDefenseHint={isMyDefense ? avail.hint : null}
                  animState={giftedUids.includes(inst.uid) ? "gift-enter" : "idle"}
                  onClick={() => toggleCard(inst.uid)}
                  onHover={setHoveredCard}
                />
              );
            })}
            {Array.from({ length: emptySlotCount }, (_, idx) => (
              <div key={`empty_${idx}`} className="gf-empty-slot" aria-hidden="true">
                <span />
                <span />
              </div>
            ))}
          </div>
        )}

        {/* Mobile Portrait Dismissible Card Detail Toast (only when reading un-staged/disabled cards) */}
        {hoveredCard && selectedUids.length === 0 && !selectedLearnedMiracle && (
          <div className="gf-mobile-inspect-toast" role="dialog" aria-label="Detalhes da carta">
            <DetailCardBox card={hoveredCard} />
            <button
              type="button"
              className="gf-mobile-inspect-close"
              onClick={() => setHoveredCard(null)}
              aria-label="Fechar detalhes da carta"
            >
              ✕
            </button>
          </div>
        )}

        {/* Chronicle Modal */}
        {showLogModal && (
          <div className="gf-modal-backdrop" onClick={() => setShowLogModal(false)}>
            <div className="gf-modal-card" onClick={(e) => e.stopPropagation()}>
              <h3>Milagres & Crônica da Batalha</h3>
              {learnedMiracleCards.length > 0 && (
                <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
                  {learnedMiracleCards.map((card) => {
                    const silenced = Boolean(me?.statuses.includes("silence"));
                    const lowMp = (me?.mp ?? 0) < card.mpCost;
                    const canCast = isMyTurn && !silenced && !lowMp;
                    return (
                      <PerformedMiracleBadge
                        key={card.id}
                        card={card}
                        selected={selectedLearnedMiracleId === card.id}
                        disabled={!canCast}
                        onClick={() => {
                          handleSelectLearnedMiracle(card.id);
                          setShowLogModal(false);
                        }}
                        onHover={setHoveredCard}
                      />
                    );
                  })}
                </div>
              )}
              <div style={{ maxHeight: 360, overflowY: "auto", fontSize: 14, lineHeight: 1.45 }}>
                {game.log.map((ev) => (
                  <div key={ev.id} className={`gf-mini-log-entry ${ev.type}`} style={{ padding: "4px 2px" }}>
                    <strong>G.F.{ev.turn}:</strong> {ev.message}
                  </div>
                ))}
              </div>
              <div className="gf-modal-actions">
                <button type="button" className="gf-btn gf-btn-primary" onClick={() => setShowLogModal(false)}>
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Death Cinematic ("VOCÊ CAIU!") */}
        {endgameStage === "death" && me && (
          <DeathCinematicOverlay
            playerName={me.name}
            reason={deathReason}
            onSkip={() => setEndgameStage(game.phase === "finished" ? "winner" : "none")}
          />
        )}

        {/* Final Winner Coronation Cinematic */}
        {game.phase === "finished" && endgameStage === "winner" && (
          <WinnerFinaleOverlay
            mode={game.mode}
            victoryTitle={victoryTitle}
            winnerName={winner?.name ?? null}
            winnerColor={winner ? (winner.isBoss ? "#991b1b" : getPlayerColor(winner.id)) : "#f59e0b"}
            winnerTeam={game.winnerTeam}
            winningTeamNames={winningTeamNames}
            isSelfWinner={isSelfWinner}
            isDraw={isDraw}
            isBossWin={isBossWin}
            turnNumber={game.turnNumber}
            mvpName={mvpPlayer?.name ?? null}
            onContinue={() => setEndgameStage("summary")}
          />
        )}
      </div>
    </GodFieldChrome>
  );
}
