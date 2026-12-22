import {
  areAllies,
  createEmptyStats,
  DEFAULT_APOCALYPSE_TURN,
  MAX_HAND_SIZE,
  MAX_LEARNED_MIRACLES,
  STARTING_HAND_SIZE,
  STARTING_HP,
  STARTING_MP,
  STARTING_YEN,
  type CardDefinition,
  type CardRegistry,
  type GameAction,
  type GameOptions,
  type GameState,
  type PlayerInput,
  type PlayerMatchStats,
  type PlayerState,
  type PublicGameView,
  type Rng
} from "./types";
import { appendLog, drawCard, drawCards, removeCardByUid } from "./deck";
import { defaultRng } from "./rng";
import { tickEndOfTurnStatuses, tickStartOfTurnStatuses } from "./status";
import { summonGuardian, triggerOpponentsGuardians } from "./guardians";
import {
  ELEMENT_LABELS,
  executeTriggers,
  extractEffectBadges,
  resolveDefenseInternal,
  validateAttackSelection
} from "./combat";

export type ActionResult =
  | { ok: true; state: GameState }
  | { ok: false; error: string };

export function createGame(
  playersInput: PlayerInput[],
  registry: CardRegistry,
  rng: Rng = defaultRng,
  gameIdOrOptions: string | GameOptions = "game_1"
): GameState {
  if (playersInput.length < 2) {
    throw new Error("Uma partida precisa de pelo menos 2 jogadores.");
  }

  const opts: GameOptions =
    typeof gameIdOrOptions === "string"
      ? { gameId: gameIdOrOptions }
      : gameIdOrOptions;
  const gameId = opts.gameId ?? "game_1";
  const mode = opts.mode ?? "ffa";
  const apocalypseTurn =
    opts.apocalypseTurn === undefined ? DEFAULT_APOCALYPSE_TURN : opts.apocalypseTurn;
  const customCardsEnabled =
    opts.customCardsEnabled ?? registry.cards.some((c) => c.namespace === "custom");
  const baseHp = opts.startingHp ?? STARTING_HP;
  const baseMp = opts.startingMp ?? STARTING_MP;
  const baseYen = opts.startingYen ?? STARTING_YEN;
  const turnTimerSec = opts.turnTimerSec ?? null;

  const stats: Record<string, PlayerMatchStats> = {};
  const players: PlayerState[] = playersInput.map((p) => {
    stats[p.id] = createEmptyStats();
    const initialHp = p.startingHpOverride ?? baseHp;
    const isBoss = Boolean(p.isBoss);
    return {
      id: p.id,
      name: p.name,
      isBot: Boolean(p.isBot),
      hp: initialHp,
      mp: p.startingMpOverride ?? baseMp,
      yen: p.startingYenOverride ?? baseYen,
      alive: true,
      hand: [],
      disease: null,
      statuses: [],
      buffs: [],
      guardianId: null,
      learnedMiracles: [],
      team: p.team ?? null,
      ...(isBoss ? { isBoss: true, bossPhase: 1 as const, bossMaxHp: initialHp } : {})
    };
  });

  const state: GameState = {
    id: gameId,
    mode,
    turnNumber: 1,
    phase: "turn_action",
    players,
    currentPlayerId: players[0].id,
    pendingAction: null,
    pendingTradeBuy: null,
    lastResolution: null,
    winnerId: null,
    winnerTeam: null,
    log: [],
    nextUid: 1,
    apocalypseTurn,
    customCardsEnabled,
    turnTimerSec,
    turnDeadlineAt: null,
    stats
  };

  for (const player of state.players) {
    drawCards(state, player, STARTING_HAND_SIZE, registry, rng, true);
  }

  appendLog(state, "game_start", `Partida iniciada! Turno de ${players[0].name}.`);
  return state;
}

function checkBossPhaseTransition(
  state: GameState,
  registry: CardRegistry,
  rng: Rng
): void {
  for (const p of state.players) {
    if (!p.isBoss || !p.alive || p.bossPhase !== 1) continue;
    const threshold = Math.floor((p.bossMaxHp ?? p.hp) / 2);
    if (p.hp <= threshold) {
      p.bossPhase = 2;
      p.mp += 12;
      if (!p.buffs.includes("adrenaline")) {
        p.buffs.push("adrenaline");
      }
      appendLog(
        state,
        "boss_enrage",
        `FÚRIA DO CHEFE! ${p.name} entrou na Fase 2 (+12 MP, Adrenalina e Guardião)!`,
        { playerId: p.id, bossPhase: 2 }
      );
      summonGuardian(state, p, registry, rng);
    }
  }
}

function checkVictory(state: GameState): boolean {
  const alive = state.players.filter((p) => p.alive);
  if (state.mode === "teams" || state.mode === "boss") {
    const aliveTeams = new Set(alive.map((p) => p.team).filter((t): t is "blue" | "red" => t !== null));
    if (aliveTeams.size <= 1) {
      state.phase = "finished";
      state.pendingAction = null;
      state.pendingTradeBuy = null;
      state.turnDeadlineAt = null;
      const winTeam = aliveTeams.size === 1 ? [...aliveTeams][0] : null;
      state.winnerTeam = winTeam;
      state.winnerId = alive[0]?.id ?? null;
      const label =
        winTeam === null
          ? "Empate! Todos os profetas caíram."
          : state.mode === "boss"
            ? winTeam === "blue"
              ? "Vitória da Raid! O Chefe foi derrotado!"
              : "Derrota! O Chefe dominou o campo!"
            : winTeam === "blue"
              ? "A Equipe Azul venceu a batalha!"
              : "A Equipe Vermelha venceu a batalha!";
      appendLog(state, "game_end", label, { winnerId: state.winnerId, winnerTeam: winTeam });
      return true;
    }
    return false;
  }

  if (alive.length <= 1) {
    state.phase = "finished";
    state.pendingAction = null;
    state.pendingTradeBuy = null;
    state.turnDeadlineAt = null;
    state.winnerId = alive.length === 1 ? alive[0].id : null;
    state.winnerTeam = null;
    appendLog(
      state,
      "game_end",
      alive.length === 1
        ? `${alive[0].name} venceu a partida!`
        : "Empate! Todos os profetas caíram.",
      { winnerId: state.winnerId }
    );
    return true;
  }
  return false;
}

function finishTurn(
  state: GameState,
  actingPlayerId: string,
  registry: CardRegistry,
  rng: Rng,
  skipGuardians = false
): void {
  if (state.stats[actingPlayerId]) {
    state.stats[actingPlayerId].turnsPlayed += 1;
  }
  checkBossPhaseTransition(state, registry, rng);
  if (checkVictory(state)) return;

  if (!skipGuardians) {
    const guardianPending = triggerOpponentsGuardians(state, actingPlayerId, registry, rng);
    checkBossPhaseTransition(state, registry, rng);
    if (checkVictory(state)) return;
    if (guardianPending) {
      state.pendingAction = guardianPending;
      state.phase = "awaiting_defense";
      state.lastResolution = null;
      return;
    }
  }

  const acting = state.players.find((p) => p.id === actingPlayerId);
  if (acting) {
    acting.buffs = acting.buffs.filter((b) => b !== "adrenaline");
    tickEndOfTurnStatuses(state, acting, rng);
  }

  const total = state.players.length;
  let idx = state.players.findIndex((p) => p.id === state.currentPlayerId);

  for (let attempts = 0; attempts < total * 2; attempts++) {
    idx = (idx + 1) % total;
    const candidate = state.players[idx];
    if (!candidate.alive) continue;

    state.currentPlayerId = candidate.id;
    state.turnNumber += 1;
    state.phase = "turn_action";
    state.pendingAction = null;
    state.pendingTradeBuy = null;

    if (state.apocalypseTurn !== null && state.turnNumber === state.apocalypseTurn) {
      appendLog(
        state,
        "apocalypse",
        `APOCALIPSE! A partir de G.F.${state.turnNumber}, Demônios podem surgir ao comprar cartas!`,
        { turn: state.turnNumber }
      );
    }

    tickStartOfTurnStatuses(state, candidate, rng, registry);
    if (checkVictory(state)) return;

    if (!candidate.alive) {
      continue;
    }

    // Run on_turn_start triggers on cards held in hand (e.g. Bolsa Furada)
    const handSnapshot = [...candidate.hand];
    for (const inst of handSnapshot) {
      const def = registry.cardsById[inst.cardId];
      if (!def || !def.triggers.some((t) => t.event === "on_turn_start")) continue;
      executeTriggers(state, def.triggers, "on_turn_start", candidate, candidate, 0, registry, rng);
    }

    if (candidate.hand.length === 0) {
      drawCard(state, candidate, registry, rng);
    }

    return;
  }

  checkVictory(state);
}

function advanceDefenseQueueOrFinishTurn(
  state: GameState,
  registry: CardRegistry,
  rng: Rng
): void {
  checkBossPhaseTransition(state, registry, rng);
  if (checkVictory(state)) return;
  const pending = state.pendingAction;
  if (!pending) {
    finishTurn(state, state.currentPlayerId, registry, rng);
    return;
  }

  while (pending.defenderQueue.length > 0) {
    const nextId = pending.defenderQueue.shift()!;
    const nextPlayer = state.players.find((p) => p.id === nextId);
    if (nextPlayer && nextPlayer.alive) {
      pending.currentDefenderId = nextPlayer.id;
      pending.sourceId = pending.originSourceId;
      pending.bounceCount = 0;
      pending.accuracyConfirmed = false;
      state.phase = "awaiting_defense";
      return;
    }
  }

  const actorId = state.currentPlayerId;
  const wasGuardianAction = Boolean(pending.guardianId);
  state.pendingAction = null;
  finishTurn(state, actorId, registry, rng, wasGuardianAction);
}

function findPlayer(state: GameState, playerId: string): PlayerState | undefined {
  return state.players.find((p) => p.id === playerId);
}

function getEnemies(state: GameState, playerId: string): PlayerState[] {
  const self = findPlayer(state, playerId);
  if (!self) return [];
  return state.players.filter((p) => p.alive && !areAllies(state, self, p));
}

/**
 * godfield.net flow: an attack with accuracy < 100% is rolled BEFORE the defender reacts.
 * The field shows the incoming card + "Acertou!" / "Errou"; only on a hit does the defender
 * get to choose armor. A miss resolves immediately and moves on (next target / next turn).
 */
function resolvePendingAccuracy(state: GameState, registry: CardRegistry, rng: Rng): void {
  for (let guard = 0; guard < 32; guard++) {
    if (state.phase !== "awaiting_defense") return;
    const pending = state.pendingAction;
    if (!pending || pending.accuracyConfirmed) return;
    if (pending.kind === "buy" || pending.kind === "sell") return;

    const source = findPlayer(state, pending.sourceId);
    const defender = findPlayer(state, pending.currentDefenderId);
    if (!defender) return;

    const usesFog = pending.kind !== "enemy_sundry" && Boolean(source?.statuses.includes("fog"));
    const effectiveAccuracy = usesFog ? Math.max(25, pending.accuracy - 25) : pending.accuracy;

    if (effectiveAccuracy >= 100) {
      pending.accuracyConfirmed = true;
      return;
    }

    const sourceName = source?.name ?? "Guardião";
    if (rng() * 100 < effectiveAccuracy) {
      pending.accuracyConfirmed = true;
      appendLog(
        state,
        "hit_confirmed",
        `${sourceName} acertou ${defender.name}! (${effectiveAccuracy}% de precisão) Defenda-se!`,
        { sourceId: pending.sourceId, defenderId: defender.id, accuracy: effectiveAccuracy }
      );
      return;
    }

    const isEffect = pending.kind === "status_miracle" || pending.kind === "enemy_sundry";
    appendLog(
      state,
      "miss",
      `${isEffect ? "O efeito" : "O ataque"} de ${sourceName} contra ${defender.name} errou! (${effectiveAccuracy}% de precisão)`,
      { sourceId: pending.sourceId, defenderId: defender.id, accuracy: effectiveAccuracy }
    );
    state.lastResolution = {
      id: state.nextUid++,
      kind:
        pending.kind === "enemy_sundry"
          ? "sundry"
          : pending.kind === "attack"
            ? "attack"
            : "miracle",
      attackerId: pending.sourceId,
      defenderId: defender.id,
      attackCardIds: [...pending.cardIds],
      defenseCardIds: [],
      attackElement: pending.element,
      attackPower: isEffect ? 0 : pending.power,
      defensePower: 0,
      outcome: "miss",
      finalDamage: 0,
      summary: `${sourceName} errou ${isEffect ? "o efeito" : "o ataque"} em ${defender.name}!`,
      targetIds: [defender.id],
      ...(pending.guardianId
        ? { guardianId: pending.guardianId, guardianMoveName: pending.guardianMoveName }
        : {})
    };
    advanceDefenseQueueOrFinishTurn(state, registry, rng);
  }
}

export function applyAction(
  originalState: GameState,
  action: GameAction,
  registry: CardRegistry,
  rng: Rng = defaultRng
): ActionResult {
  const result = applyActionCore(originalState, action, registry, rng);
  if (result.ok && result.state.phase === "awaiting_defense") {
    resolvePendingAccuracy(result.state, registry, rng);
  }
  return result;
}

function applyActionCore(
  originalState: GameState,
  action: GameAction,
  registry: CardRegistry,
  rng: Rng = defaultRng
): ActionResult {
  const state = structuredClone(originalState) as GameState;

  if (state.phase === "finished") {
    return { ok: false, error: "A partida já terminou." };
  }

  const player = findPlayer(state, action.playerId);
  if (!player || !player.alive) {
    return { ok: false, error: "Jogador inválido ou eliminado." };
  }

  // Defense resolution phase
  if (action.type === "defend") {
    if (state.phase !== "awaiting_defense" || !state.pendingAction) {
      return { ok: false, error: "Não há ataque aguardando defesa." };
    }
    if (state.pendingAction.currentDefenderId !== player.id) {
      return { ok: false, error: "Não é a sua vez de defender." };
    }
    const res = resolveDefenseInternal(
      state,
      player,
      action.cardUids,
      action.redirectTargetId,
      registry,
      rng
    );
    if (!res.ok) return res;
    if (res.bounced || res.awaitingBuy) {
      checkBossPhaseTransition(state, registry, rng);
      checkVictory(state);
      return { ok: true, state };
    }
    advanceDefenseQueueOrFinishTurn(state, registry, rng);
    return { ok: true, state };
  }

  // Buy resolution phase
  if (action.type === "resolve_trade_buy") {
    if (state.phase !== "awaiting_trade_buy" || !state.pendingTradeBuy) {
      return { ok: false, error: "Não há compra aguardando decisão." };
    }
    if (state.pendingTradeBuy.buyerId !== player.id) {
      return { ok: false, error: "Apenas o comprador pode decidir esta compra." };
    }

    const trade = state.pendingTradeBuy;
    const seller = findPlayer(state, trade.sellerId);
    const cardDef = registry.cardsById[trade.revealedCardId];

    if (action.accept) {
      if (!seller || !seller.alive) {
        appendLog(state, "trade_buy", "A compra falhou porque o vendedor foi eliminado.");
      } else if (player.yen < trade.price) {
        return { ok: false, error: "Você não tem ¥ suficiente para comprar esta carta." };
      } else if (player.hand.length >= MAX_HAND_SIZE) {
        return { ok: false, error: "Sua mão está cheia." };
      } else {
        const stolen = removeCardByUid(seller, trade.revealedCardUid);
        if (stolen) {
          player.yen -= trade.price;
          seller.yen += trade.price;
          player.hand.push(stolen);
          appendLog(
            state,
            "trade_buy",
            `${player.name} comprou ${cardDef?.name ?? "uma carta"} de ${seller.name} por ¥${trade.price}!`,
            { buyerId: player.id, sellerId: seller.id, cardId: stolen.cardId, price: trade.price }
          );
        }
      }
    } else {
      appendLog(
        state,
        "trade_buy",
        `${player.name} recusou comprar a carta revelada de ${seller?.name ?? "oponente"}.`,
        { buyerId: player.id, sellerId: trade.sellerId }
      );
    }

    state.lastResolution = {
      id: state.nextUid++,
      kind: "trade",
      attackerId: player.id,
      defenderId: seller?.id,
      attackCardIds: [trade.revealedCardId],
      defenseCardIds: [],
      attackElement: "none",
      attackPower: trade.price,
      defensePower: 0,
      outcome: "effect",
      finalDamage: 0,
      summary: action.accept
        ? `${player.name} comprou ${cardDef?.name ?? "carta"} de ${seller?.name ?? "oponente"} por ¥${trade.price}.`
        : `${player.name} recusou a compra.`,
      targetIds: seller ? [seller.id] : [],
      effectBadges: [
        action.accept
          ? `💰 Comprou por $${trade.price}`
          : "↩ Recusou compra"
      ]
    };
    state.pendingTradeBuy = null;
    finishTurn(state, player.id, registry, rng);
    return { ok: true, state };
  }

  // Turn actions
  if (state.phase !== "turn_action") {
    return { ok: false, error: "Aguardando resolução de ação pendente." };
  }
  if (state.currentPlayerId !== player.id) {
    return { ok: false, error: "Não é o seu turno." };
  }

  switch (action.type) {
    case "pray": {
      const drawn = drawCard(state, player, registry, rng);
      appendLog(
        state,
        "pray",
        drawn
          ? `${player.name} rezou e comprou 1 carta.`
          : `${player.name} rezou, mas sua mão já está cheia.`,
        { playerId: player.id }
      );
      state.lastResolution = {
        id: state.nextUid++,
        kind: "pray",
        attackerId: player.id,
        defenderId: player.id,
        attackCardIds: [],
        defenseCardIds: [],
        attackElement: "none",
        attackPower: 0,
        defensePower: 0,
        outcome: "pray",
        finalDamage: 0,
        summary: drawn
          ? `${player.name} rezou e comprou 1 carta.`
          : `${player.name} rezou (mão cheia).`,
        targetIds: [player.id],
        effectBadges: [drawn ? "🃏 +1 Carta" : "Mão cheia"]
      };
      finishTurn(state, player.id, registry, rng);
      return { ok: true, state };
    }

    case "play_attack": {
      const validation = validateAttackSelection(player, action.cardUids, registry);
      if (!validation.ok) return validation;

      const enemies = getEnemies(state, player.id);
      if (enemies.length === 0) {
        return { ok: false, error: "Não há inimigos vivos." };
      }

      let targets: PlayerState[];
      if (validation.isAoe) {
        targets = enemies;
      } else {
        const chosen = action.targetId
          ? enemies.find((e) => e.id === action.targetId)
          : enemies.length === 1
            ? enemies[0]
            : undefined;
        if (!chosen) {
          return { ok: false, error: "Selecione um alvo inimigo válido." };
        }
        targets = [chosen];
      }

      const cardIds = validation.defs.map((d) => d.id);
      const triggers = validation.defs.flatMap((d) => d.triggers);
      const names = validation.defs.map((d) => d.name).join(" + ");

      player.mp -= validation.totalMpCost;
      if (validation.primaryCount > 1) {
        player.buffs = player.buffs.filter((b) => b !== "adrenaline");
      }

      for (const uid of action.cardUids) {
        removeCardByUid(player, uid);
      }
      drawCards(state, player, action.cardUids.length, registry, rng);
      if (checkVictory(state)) return { ok: true, state };
      if (!player.alive) {
        finishTurn(state, player.id, registry, rng);
        return { ok: true, state };
      }

      appendLog(
        state,
        "attack",
        `${player.name} atacou ${validation.isAoe ? "TODOS os inimigos" : targets[0].name} com ${names} (${validation.power} ${ELEMENT_LABELS[validation.element]})!`,
        {
          sourceId: player.id,
          cardIds,
          power: validation.power,
          element: validation.element,
          targetIds: targets.map((t) => t.id)
        }
      );

      executeTriggers(state, triggers, "on_play", player, targets[0], 0, registry, rng, {
        mpSpent: validation.totalMpCost
      });

      state.lastResolution = null;
      state.pendingAction = {
        kind: "attack",
        sourceId: player.id,
        originSourceId: player.id,
        cardIds,
        power: validation.power,
        element: validation.element,
        accuracy: validation.accuracy,
        triggers,
        defenderQueue: targets.slice(1).map((t) => t.id),
        currentDefenderId: targets[0].id,
        bounceCount: 0,
        mpSpent: validation.totalMpCost,
        ignoreElementBonus: validation.ignoreElementBonus,
        economyDamage: validation.economyDamage
      };
      state.phase = "awaiting_defense";
      return { ok: true, state };
    }

    case "play_miracle": {
      if (player.statuses.includes("silence")) {
        return { ok: false, error: "Você está silenciado e não pode usar milagres!" };
      }

      let def: CardDefinition | undefined;
      let fromHandUid: string | null = null;
      if (action.cardUid) {
        const inst = player.hand.find((c) => c.uid === action.cardUid);
        if (!inst) return { ok: false, error: "Carta não encontrada na mão." };
        def = registry.cardsById[inst.cardId];
        fromHandUid = inst.uid;
      } else if (action.miracleCardId) {
        if (!player.learnedMiracles.includes(action.miracleCardId)) {
          return { ok: false, error: "Você ainda não aprendeu este milagre." };
        }
        def = registry.cardsById[action.miracleCardId];
      } else {
        return { ok: false, error: "Selecione um milagre válido." };
      }

      if (!def || def.type !== "miracle") {
        return { ok: false, error: "Esta carta não é um milagre." };
      }
      if (player.mp < def.mpCost) {
        return { ok: false, error: `MP insuficiente (precisa de ${def.mpCost} MP).` };
      }

      const consumeAndLearn = () => {
        player.mp -= def!.mpCost;
        if (fromHandUid) {
          removeCardByUid(player, fromHandUid);
          if (!player.learnedMiracles.includes(def!.id)) {
            player.learnedMiracles.push(def!.id);
            if (player.learnedMiracles.length > MAX_LEARNED_MIRACLES) {
              player.learnedMiracles.shift();
            }
          }
        }
        drawCard(state, player, registry, rng);
      };

      const isOffensive = def.power > 0;
      const globalEffects = new Set([
        "drain_all_enemies_yen",
        "war_tax",
        "random_status_all",
        "trigger_phenomenon"
      ]);
      const isGlobalOrSelf =
        def.target === "self" ||
        def.target === "all_players" ||
        (!isOffensive && def.triggers.some((t) => globalEffects.has(t.effect)));

      if (isGlobalOrSelf) {
        consumeAndLearn();
        appendLog(state, "miracle", `${player.name} lançou ${def.name} (${def.mpCost} MP)!`, {
          playerId: player.id,
          cardId: def.id
        });
        const logStartIdx = state.log.length;
        const enemies = getEnemies(state, player.id);
        if (def.target === "self" || def.target === "all_players") {
          executeTriggers(state, def.triggers, "on_play", player, player, 0, registry, rng);
        } else {
          const targets = def.target === "all_enemies" ? enemies : enemies.slice(0, 1);
          if (targets.length === 0) {
            executeTriggers(state, def.triggers, "on_play", player, player, 0, registry, rng);
          } else {
            targets.forEach((target, idx) => {
              const triggersToRun =
                idx === 0
                  ? def!.triggers
                  : def!.triggers.filter((t) => !globalEffects.has(t.effect));
              executeTriggers(state, triggersToRun, "on_play", player, target, 0, registry, rng);
            });
          }
        }
        const targetIds =
          def.target === "self"
            ? [player.id]
            : def.target === "all_players"
              ? state.players.filter((p) => p.alive).map((p) => p.id)
              : enemies.map((p) => p.id);
        state.lastResolution = {
          id: state.nextUid++,
          kind: "miracle",
          attackerId: player.id,
          defenderId: def.target === "self" ? player.id : undefined,
          attackCardIds: [def.id],
          defenseCardIds: [],
          attackElement: def.element,
          attackPower: 0,
          defensePower: 0,
          outcome: "effect",
          finalDamage: 0,
          summary: `${player.name} lançou ${def.name}!`,
          targetIds,
          effectBadges: extractEffectBadges(state.log.slice(logStartIdx))
        };
        finishTurn(state, player.id, registry, rng);
        return { ok: true, state };
      }

      const enemies = getEnemies(state, player.id);
      if (enemies.length === 0) {
        return { ok: false, error: "Não há inimigos vivos." };
      }

      let targets: PlayerState[];
      if (def.target === "all_enemies") {
        targets = enemies;
      } else {
        const chosen = action.targetId
          ? enemies.find((e) => e.id === action.targetId)
          : enemies.length === 1
            ? enemies[0]
            : undefined;
        if (!chosen) return { ok: false, error: "Selecione um alvo inimigo válido." };
        targets = [chosen];
      }

      consumeAndLearn();
      if (checkVictory(state)) return { ok: true, state };
      if (!player.alive) {
        finishTurn(state, player.id, registry, rng);
        return { ok: true, state };
      }

      appendLog(
        state,
        "miracle",
        isOffensive
          ? `${player.name} lançou ${def.name} (${def.power} ${ELEMENT_LABELS[def.element]}) em ${def.target === "all_enemies" ? "TODOS os inimigos" : targets[0].name}!`
          : `${player.name} lançou ${def.name} em ${def.target === "all_enemies" ? "TODOS os inimigos" : targets[0].name}!`,
        {
          sourceId: player.id,
          cardId: def.id,
          ...(isOffensive ? { power: def.power, element: def.element } : {})
        }
      );
      state.lastResolution = null;
      state.pendingAction = {
        kind: isOffensive ? "miracle" : "status_miracle",
        sourceId: player.id,
        originSourceId: player.id,
        cardIds: [def.id],
        power: isOffensive ? def.power : 0,
        element: def.element,
        accuracy: def.accuracy ?? 100,
        triggers: def.triggers,
        defenderQueue: targets.slice(1).map((t) => t.id),
        currentDefenderId: targets[0].id,
        bounceCount: 0
      };
      state.phase = "awaiting_defense";
      return { ok: true, state };
    }

    case "play_sundry": {
      const inst = player.hand.find((c) => c.uid === action.cardUid);
      if (!inst) return { ok: false, error: "Carta não encontrada na mão." };
      const def = registry.cardsById[inst.cardId];
      if (!def || def.type !== "sundry") {
        return { ok: false, error: "Esta carta não é um item." };
      }

      const mercTrigger = def.triggers.find((t) => t.effect === "mercenary_guardian");
      const yenCost = mercTrigger ? Math.max(0, Number(mercTrigger.value ?? 10)) : 0;
      if (yenCost > 0 && player.yen < yenCost) {
        return { ok: false, error: `¥ insuficiente para contratar (precisa de ¥${yenCost}).` };
      }

      let target: PlayerState = player;
      if (def.target === "single_enemy") {
        const enemies = getEnemies(state, player.id);
        const chosen = action.targetId
          ? enemies.find((e) => e.id === action.targetId)
          : enemies.length === 1
            ? enemies[0]
            : undefined;
        if (!chosen) return { ok: false, error: "Selecione um alvo inimigo válido." };
        target = chosen;
      } else if (def.target === "any_player" && action.targetId) {
        const chosen = state.players.find((p) => p.alive && p.id === action.targetId);
        if (!chosen) return { ok: false, error: "Alvo inválido." };
        target = chosen;
      }

      if (yenCost > 0) {
        player.yen -= yenCost;
      }
      removeCardByUid(player, inst.uid);
      drawCard(state, player, registry, rng);
      if (checkVictory(state)) return { ok: true, state };
      if (!player.alive) {
        finishTurn(state, player.id, registry, rng);
        return { ok: true, state };
      }

      appendLog(
        state,
        "sundry",
        target.id === player.id
          ? `${player.name} usou ${def.name}.`
          : `${player.name} usou ${def.name} em ${target.name}.`,
        { playerId: player.id, targetId: target.id, cardId: def.id }
      );

      if (target.id !== player.id && !areAllies(state, player, target)) {
        state.lastResolution = null;
        state.pendingAction = {
          kind: "enemy_sundry",
          sourceId: player.id,
          originSourceId: player.id,
          cardIds: [def.id],
          power: 0,
          element: def.element,
          accuracy: def.accuracy ?? 100,
          triggers: def.triggers,
          defenderQueue: [],
          currentDefenderId: target.id,
          bounceCount: 0
        };
        state.phase = "awaiting_defense";
        return { ok: true, state };
      }

      const logStartIdx = state.log.length;
      executeTriggers(state, def.triggers, "on_play", player, target, 0, registry, rng);
      state.lastResolution = {
        id: state.nextUid++,
        kind: "sundry",
        attackerId: player.id,
        defenderId: target.id,
        attackCardIds: [def.id],
        defenseCardIds: [],
        attackElement: def.element,
        attackPower: 0,
        defensePower: 0,
        outcome: "effect",
        finalDamage: 0,
        summary:
          target.id === player.id
            ? `${player.name} usou ${def.name}.`
            : `${player.name} usou ${def.name} em ${target.name}.`,
        targetIds: [target.id],
        effectBadges: extractEffectBadges(state.log.slice(logStartIdx))
      };
      finishTurn(state, player.id, registry, rng);
      return { ok: true, state };
    }

    case "play_trade_buy": {
      const inst = player.hand.find((c) => c.uid === action.cardUid);
      if (!inst) return { ok: false, error: "Carta Comprar não encontrada na mão." };
      const def = registry.cardsById[inst.cardId];
      if (!def || def.type !== "trade" || def.tradeKind !== "buy") {
        return { ok: false, error: "Esta carta não é Comprar (Buy)." };
      }
      const seller = findPlayer(state, action.targetId);
      if (!seller || !seller.alive || areAllies(state, player, seller)) {
        return { ok: false, error: "Alvo inválido para Comprar." };
      }
      if (seller.hand.length === 0) {
        return { ok: false, error: "O alvo não possui cartas na mão." };
      }

      removeCardByUid(player, inst.uid);
      drawCard(state, player, registry, rng);
      if (checkVictory(state)) return { ok: true, state };
      if (!player.alive) {
        finishTurn(state, player.id, registry, rng);
        return { ok: true, state };
      }

      appendLog(
        state,
        "trade_buy",
        `${player.name} usou ${def.name} em ${seller.name}!`,
        { sourceId: player.id, targetId: seller.id, cardId: def.id }
      );

      state.lastResolution = null;
      state.pendingAction = {
        kind: "buy",
        sourceId: player.id,
        originSourceId: player.id,
        cardIds: [def.id],
        price: def.price,
        power: 0,
        element: "none",
        accuracy: 100,
        triggers: [],
        defenderQueue: [],
        currentDefenderId: seller.id,
        bounceCount: 0
      };
      state.phase = "awaiting_defense";
      return { ok: true, state };
    }

    case "discard_cards": {
      if (!action.cardUids || action.cardUids.length === 0) {
        return { ok: false, error: "Selecione pelo menos 1 carta para descartar." };
      }
      const seen = new Set<string>();
      const removedDefs: CardDefinition[] = [];
      for (const uid of action.cardUids) {
        if (seen.has(uid)) {
          return { ok: false, error: "Carta selecionada em duplicidade." };
        }
        seen.add(uid);
        const inst = player.hand.find((c) => c.uid === uid);
        if (!inst) {
          return { ok: false, error: "Carta não encontrada na mão." };
        }
        const def = registry.cardsById[inst.cardId];
        if (def) removedDefs.push(def);
      }

      for (const uid of action.cardUids) {
        removeCardByUid(player, uid);
      }

      const apocalypseActive =
        state.apocalypseTurn !== null && state.turnNumber >= state.apocalypseTurn;
      if (apocalypseActive) {
        drawCards(state, player, removedDefs.length, registry, rng);
      }

      const verb = apocalypseActive ? "oferendou" : "descartou";
      appendLog(
        state,
        "discard",
        apocalypseActive
          ? `${player.name} oferendou ${removedDefs.length} carta(s) e comprou novas!`
          : `${player.name} descartou ${removedDefs.length} carta(s).`,
        { playerId: player.id, amount: removedDefs.length, apocalypse: apocalypseActive }
      );
      state.lastResolution = {
        id: state.nextUid++,
        kind: "discard",
        attackerId: player.id,
        defenderId: player.id,
        attackCardIds: removedDefs.map((d) => d.id),
        defenseCardIds: [],
        attackElement: "none",
        attackPower: 0,
        defensePower: 0,
        outcome: "effect",
        finalDamage: 0,
        summary: `${player.name} ${verb} ${removedDefs.length} carta(s).`,
        targetIds: [player.id],
        effectBadges: [
          apocalypseActive
            ? `✦ Oferendou ${removedDefs.length}`
            : `🗑 -${removedDefs.length}`
        ]
      };
      finishTurn(state, player.id, registry, rng);
      return { ok: true, state };
    }

    case "play_trade_sell": {
      const inst = player.hand.find((c) => c.uid === action.cardUid);
      if (!inst) return { ok: false, error: "Carta Vender não encontrada na mão." };
      const def = registry.cardsById[inst.cardId];
      if (!def || def.type !== "trade" || def.tradeKind !== "sell") {
        return { ok: false, error: "Esta carta não é Vender (Sell)." };
      }
      if (action.offeredCardUid === action.cardUid) {
        return { ok: false, error: "Escolha outra carta para vender." };
      }
      const offered = player.hand.find((c) => c.uid === action.offeredCardUid);
      if (!offered) {
        return { ok: false, error: "Carta a vender não encontrada na mão." };
      }
      const target = findPlayer(state, action.targetId);
      if (!target || !target.alive || areAllies(state, player, target)) {
        return { ok: false, error: "Alvo inválido para Vender." };
      }

      const offeredDef = registry.cardsById[offered.cardId];
      const price = offeredDef?.price ?? 5;

      removeCardByUid(player, inst.uid);
      removeCardByUid(player, offered.uid);
      drawCards(state, player, 2, registry, rng);
      if (checkVictory(state)) return { ok: true, state };
      if (!player.alive) {
        finishTurn(state, player.id, registry, rng);
        return { ok: true, state };
      }

      appendLog(
        state,
        "trade_sell",
        `${player.name} tentou vender ${offeredDef?.name ?? "uma carta"} para ${target.name} por ¥${price}!`,
        { sourceId: player.id, targetId: target.id, offeredCardId: offered.cardId, price }
      );

      state.lastResolution = null;
      state.pendingAction = {
        kind: "sell",
        sourceId: player.id,
        originSourceId: player.id,
        cardIds: [def.id],
        offeredCardUid: offered.uid,
        offeredCardId: offered.cardId,
        price,
        power: price,
        element: "none",
        accuracy: 100,
        triggers: [],
        defenderQueue: [],
        currentDefenderId: target.id,
        bounceCount: 0
      };
      state.phase = "awaiting_defense";
      return { ok: true, state };
    }

    case "play_trade_exchange": {
      const inst = player.hand.find((c) => c.uid === action.cardUid);
      if (!inst) return { ok: false, error: "Carta Trocar não encontrada na mão." };
      const def = registry.cardsById[inst.cardId];
      if (!def || def.type !== "trade" || def.tradeKind !== "exchange") {
        return { ok: false, error: "Esta carta não é Trocar (Exchange)." };
      }

      const { hp, mp, yen } = action;
      if (!Number.isInteger(hp) || !Number.isInteger(mp) || !Number.isInteger(yen)) {
        return { ok: false, error: "Valores devem ser inteiros." };
      }
      if (hp < 1 || mp < 0 || yen < 0) {
        return { ok: false, error: "HP mínimo é 1; MP e ¥ não podem ser negativos." };
      }
      const currentTotal = player.hp + player.mp + player.yen;
      if (hp + mp + yen !== currentTotal) {
        return {
          ok: false,
          error: `A soma de HP + MP + ¥ deve permanecer ${currentTotal}.`
        };
      }

      removeCardByUid(player, inst.uid);
      drawCard(state, player, registry, rng);
      if (checkVictory(state)) return { ok: true, state };
      if (!player.alive) {
        finishTurn(state, player.id, registry, rng);
        return { ok: true, state };
      }

      player.hp = hp;
      player.mp = mp;
      player.yen = yen;

      appendLog(
        state,
        "trade_exchange",
        `${player.name} redistribuiu seus atributos para ${hp} HP / ${mp} MP / ¥${yen}!`,
        { playerId: player.id, hp, mp, yen }
      );
      state.lastResolution = {
        id: state.nextUid++,
        kind: "trade",
        attackerId: player.id,
        defenderId: player.id,
        attackCardIds: [def.id],
        defenseCardIds: [],
        attackElement: "none",
        attackPower: 0,
        defensePower: 0,
        outcome: "effect",
        finalDamage: 0,
        summary: `${player.name} trocou para ${hp} HP / ${mp} MP / ¥${yen}!`,
        targetIds: [player.id],
        effectBadges: [`HP ${hp} · MP ${mp} · $${yen}`]
      };
      finishTurn(state, player.id, registry, rng);
      return { ok: true, state };
    }
  }
}

export function getPlayerView(state: GameState, viewerId: string): PublicGameView {
  const pendingBuy = state.pendingTradeBuy
    ? {
        buyerId: state.pendingTradeBuy.buyerId,
        sellerId: state.pendingTradeBuy.sellerId,
        price: state.pendingTradeBuy.price,
        revealedCardId:
          viewerId === state.pendingTradeBuy.buyerId ||
          viewerId === state.pendingTradeBuy.sellerId
            ? state.pendingTradeBuy.revealedCardId
            : undefined
      }
    : null;

  return {
    id: state.id,
    mode: state.mode,
    turnNumber: state.turnNumber,
    phase: state.phase,
    currentPlayerId: state.currentPlayerId,
    pendingAction: state.pendingAction ? structuredClone(state.pendingAction) : null,
    pendingTradeBuy: pendingBuy,
    lastResolution: state.lastResolution
      ? {
          ...state.lastResolution,
          attackCardIds: [...state.lastResolution.attackCardIds],
          defenseCardIds: [...state.lastResolution.defenseCardIds],
          ...(state.lastResolution.targetIds ? { targetIds: [...state.lastResolution.targetIds] } : {}),
          ...(state.lastResolution.effectBadges ? { effectBadges: [...state.lastResolution.effectBadges] } : {})
        }
      : null,
    winnerId: state.winnerId,
    winnerTeam: state.winnerTeam,
    log: state.log.slice(-60),
    apocalypseTurn: state.apocalypseTurn,
    customCardsEnabled: state.customCardsEnabled,
    turnTimerSec: state.turnTimerSec,
    turnDeadlineAt: state.turnDeadlineAt ?? null,
    stats: structuredClone(state.stats),
    players: state.players.map((p) => ({
      id: p.id,
      name: p.name,
      isBot: p.isBot,
      hp: p.hp,
      mp: p.mp,
      yen: p.yen,
      alive: p.alive,
      handCount: p.hand.length,
      hand: p.id === viewerId ? p.hand.map((c) => ({ ...c })) : undefined,
      disease: p.disease,
      statuses: [...p.statuses],
      buffs: [...p.buffs],
      guardianId: p.guardianId,
      learnedMiracles: [...p.learnedMiracles],
      team: p.team,
      ...(p.isBoss ? { isBoss: true, bossPhase: p.bossPhase, bossMaxHp: p.bossMaxHp } : {})
    }))
  };
}
