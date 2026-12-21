import { areAllies, type CardRegistry, type GameAction, type GameState, type Rng } from "./types";
import { defaultRng, pickRandom } from "./rng";
import {
  canArmorBlockElement,
  isBlockMiracle,
  isBounceAttack,
  isCrackedMirror,
  isReflectAll
} from "./combat";

export function chooseBotAction(
  state: GameState,
  botId: string,
  registry: CardRegistry,
  rng: Rng = defaultRng
): GameAction {
  const bot = state.players.find((p) => p.id === botId);
  if (!bot) {
    return { type: "pray", playerId: botId };
  }

  // Pending buy decision
  if (state.phase === "awaiting_trade_buy" && state.pendingTradeBuy?.buyerId === botId) {
    const { price, revealedCardId } = state.pendingTradeBuy;
    const def = registry.cardsById[revealedCardId];
    const shouldBuy =
      bot.yen >= price &&
      bot.hand.length < 18 &&
      (def?.type === "weapon" || def?.type === "armor" || def?.type === "miracle" || bot.yen >= price + 10);
    return { type: "resolve_trade_buy", playerId: botId, accept: shouldBuy };
  }

  // Pending defense decision
  if (state.phase === "awaiting_defense" && state.pendingAction?.currentDefenderId === botId) {
    const pending = state.pendingAction;
    const armors = bot.hand
      .map((inst) => ({ inst, def: registry.cardsById[inst.cardId] }))
      .filter((x) => x.def && x.def.type === "armor");

    if (pending.kind === "sell" || pending.kind === "buy" || pending.kind === "enemy_sundry") {
      const superMirror = armors.find((x) => isReflectAll(x.def));
      const shouldReflect =
        superMirror &&
        (pending.kind === "buy" ||
          (pending.kind === "sell" && (pending.price ?? 0) >= 8) ||
          (pending.kind === "enemy_sundry" && rng() < 0.6));
      if (shouldReflect && superMirror) {
        return {
          type: "defend",
          playerId: botId,
          cardUids: [superMirror.inst.uid],
          redirectTargetId: pending.sourceId
        };
      }
      return { type: "defend", playerId: botId, cardUids: [] };
    }

    if (pending.kind === "status_miracle") {
      const blockMir = armors.find((x) => isBlockMiracle(x.def));
      if (blockMir) {
        return { type: "defend", playerId: botId, cardUids: [blockMir.inst.uid] };
      }
      const cracked = armors.find((x) => isCrackedMirror(x.def));
      if (cracked) {
        return {
          type: "defend",
          playerId: botId,
          cardUids: [cracked.inst.uid],
          redirectTargetId: pending.sourceId
        };
      }
      const superMir = armors.find((x) => isReflectAll(x.def));
      if (superMir && rng() < 0.7) {
        return {
          type: "defend",
          playerId: botId,
          cardUids: [superMir.inst.uid],
          redirectTargetId: pending.sourceId
        };
      }
      return { type: "defend", playerId: botId, cardUids: [] };
    }

    // Use Escudo do Céu (block_miracle) or reflector on lethal / Dark / high power / Light attacks
    const blockMiracleArmor = pending.kind === "miracle" ? armors.find((x) => isBlockMiracle(x.def)) : undefined;
    if (blockMiracleArmor) {
      return { type: "defend", playerId: botId, cardUids: [blockMiracleArmor.inst.uid] };
    }
    const superMirror = armors.find((x) => isReflectAll(x.def));
    const mirror = armors.find((x) => isBounceAttack(x.def));
    const crackedMirror = armors.find((x) => isCrackedMirror(x.def));
    if (
      superMirror &&
      (pending.element === "dark" ||
        pending.element === "light" ||
        pending.power >= 8 ||
        pending.power >= bot.hp)
    ) {
      return {
        type: "defend",
        playerId: botId,
        cardUids: [superMirror.inst.uid],
        redirectTargetId: pending.sourceId
      };
    }
    if (
      crackedMirror &&
      !(pending.kind === "attack" && pending.element === "none") &&
      (pending.element === "dark" ||
        pending.element === "light" ||
        pending.kind === "miracle" ||
        pending.power >= 6 ||
        pending.power >= bot.hp)
    ) {
      return {
        type: "defend",
        playerId: botId,
        cardUids: [crackedMirror.inst.uid],
        redirectTargetId: pending.sourceId
      };
    }
    if (
      pending.kind === "attack" &&
      mirror &&
      (pending.element === "dark" || pending.power >= 7 || pending.power >= bot.hp)
    ) {
      return {
        type: "defend",
        playerId: botId,
        cardUids: [mirror.inst.uid],
        redirectTargetId: pending.sourceId
      };
    }

    const compatible = armors
      .filter(
        (x) =>
          !isReflectAll(x.def) &&
          !isBounceAttack(x.def) &&
          !isCrackedMirror(x.def) &&
          canArmorBlockElement(x.def, pending.element)
      )
      .sort((a, b) => b.def.power - a.def.power);

    if (compatible.length === 0) {
      return { type: "defend", playerId: botId, cardUids: [] };
    }

    const hasFlash = bot.statuses.includes("flash");
    const chosenUids: string[] = [];
    let blocked = 0;

    for (const item of compatible) {
      chosenUids.push(item.inst.uid);
      blocked += item.def.power;
      if (hasFlash || blocked >= pending.power) break;
    }

    return { type: "defend", playerId: botId, cardUids: chosenUids };
  }

  // Turn action
  const enemies = state.players.filter((p) => p.alive && !areAllies(state, bot, p));
  if (enemies.length === 0) {
    return { type: "pray", playerId: botId };
  }
  const target = pickRandom(enemies, rng);

  // Heal a low-HP teammate when holding an any_player healing sundry in team/boss modes
  if (state.mode !== "ffa") {
    const woundedAlly = state.players.find(
      (p) => p.alive && p.id !== botId && areAllies(state, bot, p) && p.hp <= 16
    );
    if (woundedAlly) {
      const allyHeal = bot.hand.find((inst) => {
        const d = registry.cardsById[inst.cardId];
        return (
          d?.type === "sundry" &&
          d.target === "any_player" &&
          d.triggers.some((t) => t.effect === "heal_hp")
        );
      });
      if (allyHeal) {
        return {
          type: "play_sundry",
          playerId: botId,
          cardUid: allyHeal.uid,
          targetId: woundedAlly.id
        };
      }
    }
  }

  // Heal or cleanse when low or diseased
  if (bot.hp <= 16 || bot.disease !== null) {
    const healSundry = bot.hand.find((inst) => {
      const d = registry.cardsById[inst.cardId];
      return (
        d?.type === "sundry" &&
        d.triggers.some(
          (t) =>
            (bot.hp <= 16 && t.effect === "heal_hp") ||
            (bot.disease !== null && t.effect === "cure_all")
        )
      );
    });
    if (healSundry) {
      return {
        type: "play_sundry",
        playerId: botId,
        cardUid: healSundry.uid,
        targetId: botId
      };
    }

    if (!bot.statuses.includes("silence")) {
      const healMiracle = bot.hand.find((inst) => {
        const d = registry.cardsById[inst.cardId];
        return (
          d?.type === "miracle" &&
          bot.mp >= d.mpCost &&
          d.triggers.some(
            (t) =>
              (bot.hp <= 16 && t.effect === "heal_hp") ||
              (bot.disease !== null && t.effect === "cure_all")
          )
        );
      });
      if (healMiracle) {
        return {
          type: "play_miracle",
          playerId: botId,
          cardUid: healMiracle.uid,
          targetId: botId
        };
      }
      const learnedHealId = bot.learnedMiracles.find((id) => {
        const d = registry.cardsById[id];
        return (
          d?.type === "miracle" &&
          bot.mp >= d.mpCost &&
          d.triggers.some(
            (t) =>
              (bot.hp <= 16 && t.effect === "heal_hp") ||
              (bot.disease !== null && t.effect === "cure_all")
          )
        );
      });
      if (learnedHealId) {
        return {
          type: "play_miracle",
          playerId: botId,
          miracleCardId: learnedHealId,
          targetId: botId
        };
      }
    }
  }

  // Play offensive/status miracle occasionally when affordable (hand or learned)
  if (!bot.statuses.includes("silence") && rng() < 0.35) {
    const miracle = bot.hand.find((inst) => {
      const d = registry.cardsById[inst.cardId];
      return d?.type === "miracle" && bot.mp >= d.mpCost && d.target !== "self";
    });
    if (miracle) {
      return {
        type: "play_miracle",
        playerId: botId,
        cardUid: miracle.uid,
        targetId: target.id
      };
    }
    if (bot.hand.length < 16) {
      const learnedId = bot.learnedMiracles.find((id) => {
        const d = registry.cardsById[id];
        return d?.type === "miracle" && bot.mp >= d.mpCost && d.target !== "self";
      });
      if (learnedId) {
        return {
          type: "play_miracle",
          playerId: botId,
          miracleCardId: learnedId,
          targetId: target.id
        };
      }
    }
  }

  // Play weapons (primary + up to 2 plus cards, respecting mpCost; plus cannot be played alone)
  const weapons = bot.hand
    .map((inst) => ({ inst, def: registry.cardsById[inst.cardId] }))
    .filter((x) => x.def?.type === "weapon" && x.def.mpCost <= bot.mp);
  const primaries = weapons
    .filter((x) => !x.def.plus)
    .sort((a, b) => b.def.power - a.def.power);

  if (primaries.length > 0) {
    const plusCards = weapons
      .filter((x) => x.def.plus)
      .sort((a, b) => b.def.power - a.def.power);

    const selected: string[] = [];
    let mpRemaining = bot.mp;
    const chosenPrimary = primaries[0];
    selected.push(chosenPrimary.inst.uid);
    mpRemaining -= chosenPrimary.def.mpCost;
    if (
      bot.buffs.includes("adrenaline") &&
      primaries.length >= 2 &&
      primaries[1].def.mpCost <= mpRemaining
    ) {
      selected.push(primaries[1].inst.uid);
      mpRemaining -= primaries[1].def.mpCost;
    }
    if (
      chosenPrimary.def.target !== "all_enemies" &&
      plusCards.length > 0 &&
      plusCards[0].def.mpCost <= mpRemaining &&
      rng() < 0.5
    ) {
      selected.push(plusCards[0].inst.uid);
    }

    return {
      type: "play_attack",
      playerId: botId,
      cardUids: selected,
      targetId: target.id
    };
  }

  // Try utility sundries (respecting mercenary yen cost)
  const sundry = bot.hand.find((inst) => {
    const d = registry.cardsById[inst.cardId];
    if (d?.type !== "sundry") return false;
    const merc = d.triggers.find((t) => t.effect === "mercenary_guardian");
    if (merc && bot.yen < Number(merc.value ?? 10)) return false;
    return true;
  });
  if (sundry) {
    const def = registry.cardsById[sundry.cardId];
    const sendToEnemy =
      def?.target === "single_enemy" ||
      (def?.tags.includes("leaky_pouch") && rng() < 0.5);
    return {
      type: "play_sundry",
      playerId: botId,
      cardUid: sundry.uid,
      targetId: sendToEnemy ? target.id : botId
    };
  }

  // Try trade cards
  const trade = bot.hand.find((inst) => registry.cardsById[inst.cardId]?.type === "trade");
  if (trade) {
    const def = registry.cardsById[trade.cardId];
    if (def?.tradeKind === "buy" && target.hand.length > 0 && bot.yen >= 5) {
      return {
        type: "play_trade_buy",
        playerId: botId,
        cardUid: trade.uid,
        targetId: target.id
      };
    }
    if (def?.tradeKind === "sell") {
      const offered = bot.hand.find((inst) => inst.uid !== trade.uid);
      if (offered) {
        return {
          type: "play_trade_sell",
          playerId: botId,
          cardUid: trade.uid,
          offeredCardUid: offered.uid,
          targetId: target.id
        };
      }
    }
    if (def?.tradeKind === "exchange" && bot.hp <= 15) {
      const total = bot.hp + bot.mp + bot.yen;
      const newHp = Math.min(40, Math.max(1, total - 5));
      const newMp = Math.min(bot.mp, total - newHp);
      const newYen = total - newHp - newMp;
      return {
        type: "play_trade_exchange",
        playerId: botId,
        cardUid: trade.uid,
        hp: newHp,
        mp: newMp,
        yen: newYen
      };
    }
  }

  return { type: "pray", playerId: botId };
}
