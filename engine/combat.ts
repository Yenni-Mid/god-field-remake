import {
  areAllies,
  MAX_BOUNCE_COUNT,
  MAX_HAND_SIZE,
  recordDamageStat,
  recordHealStat,
  type CardDefinition,
  type CardRegistry,
  type CombatEvent,
  type DiseaseStage,
  type Element,
  type GameState,
  type PendingAction,
  type PlayerState,
  type Rng,
  type TacticalStatus,
  type TriggerDefinition
} from "./types";
import { appendLog, drawCard, drawCards, removeCardByUid } from "./deck";
import {
  applyDisease,
  applyTacticalStatus,
  cureAllStatuses,
  DISEASE_LABELS,
  markKoIfDead,
  STATUS_LABELS
} from "./status";
import { maybeDismissGuardianOnDamage, summonGuardian } from "./guardians";
import { triggerPhenomenon } from "./phenomena";

const BASIC_ELEMENTS: Element[] = ["fire", "water", "wood", "earth"];

export const ELEMENT_LABELS: Record<Element, string> = {
  none: "Sem Elemento",
  fire: "Fogo",
  water: "Água",
  wood: "Madeira",
  earth: "Terra",
  light: "Luz",
  dark: "Trevas"
};

export function combineAttackElements(elements: Element[]): Element {
  let current: Element = "none";
  for (const el of elements) {
    if (el === "none") continue;
    if (current === "none") {
      current = el;
      continue;
    }
    if (current === el) {
      continue;
    }
    if (current === "light" && BASIC_ELEMENTS.includes(el)) {
      current = el;
      continue;
    }
    if (el === "light" && BASIC_ELEMENTS.includes(current)) {
      continue;
    }
    // Incompatible combination reverts to non-elemental
    return "none";
  }
  return current;
}

export function isReflectAll(card: CardDefinition): boolean {
  return card.tags.includes("reflect_all");
}

export function isBounceAttack(card: CardDefinition): boolean {
  return card.tags.includes("bounce_attack");
}

export function isCrackedMirror(card: CardDefinition): boolean {
  return card.tags.includes("reflect_elemental_double_physical");
}

export function isAnyReflector(card: CardDefinition): boolean {
  return isReflectAll(card) || isBounceAttack(card) || isCrackedMirror(card);
}

export function isBlockMiracle(card: CardDefinition): boolean {
  return card.tags.includes("block_miracle");
}

export function canArmorBlockElement(armor: CardDefinition, attackElement: Element): boolean {
  if (armor.type !== "armor") return false;
  if (isReflectAll(armor)) return true;
  if (isBounceAttack(armor)) return true;
  if (isCrackedMirror(armor)) return true;
  if (attackElement === "light") return false;
  if (attackElement === "none" || attackElement === "dark") return true;
  if (armor.tags.includes("blocks_any_element")) return true;
  if (attackElement === "fire") return armor.element === "water";
  if (attackElement === "water") return armor.element === "fire";
  if (attackElement === "wood") return armor.element === "earth";
  if (attackElement === "earth") return armor.element === "wood";
  return false;
}

export function getCardsFromUids(
  player: PlayerState,
  cardUids: string[],
  registry: CardRegistry
): { error: string } | { defs: CardDefinition[] } {
  const seen = new Set<string>();
  const defs: CardDefinition[] = [];
  for (const uid of cardUids) {
    if (seen.has(uid)) {
      return { error: "Carta selecionada em duplicidade." };
    }
    seen.add(uid);
    const inst = player.hand.find((c) => c.uid === uid);
    if (!inst) {
      return { error: "Carta não encontrada na mão do jogador." };
    }
    const def = registry.cardsById[inst.cardId];
    if (!def) {
      return { error: `Definição de carta inválida: ${inst.cardId}` };
    }
    defs.push(def);
  }
  return { defs };
}

export function validateAttackSelection(
  player: PlayerState,
  cardUids: string[],
  registry: CardRegistry
):
  | {
      ok: true;
      defs: CardDefinition[];
      power: number;
      element: Element;
      accuracy: number;
      isAoe: boolean;
      totalMpCost: number;
      primaryCount: number;
      ignoreElementBonus: boolean;
      economyDamage: boolean;
    }
  | { ok: false; error: string } {
  if (cardUids.length === 0) {
    return { ok: false, error: "Selecione pelo menos 1 arma para atacar." };
  }
  const res = getCardsFromUids(player, cardUids, registry);
  if ("error" in res) return { ok: false, error: res.error };

  let primaryCount = 0;
  let isAoe = false;
  let power = 0;
  let accuracy = 100;
  let totalMpCost = 0;
  let ignoreElementBonus = false;
  let economyDamage = false;
  const elements: Element[] = [];

  for (const def of res.defs) {
    if (def.type !== "weapon") {
      return { ok: false, error: `${def.name} não é uma arma.` };
    }
    if (!def.plus) {
      primaryCount++;
    }
    if (def.target === "all_enemies") {
      isAoe = true;
    }
    if (def.tags.includes("ignore_element_bonus")) {
      ignoreElementBonus = true;
    }
    if (def.tags.includes("economy_damage")) {
      economyDamage = true;
    }
    power += def.power;
    totalMpCost += def.mpCost;
    accuracy = Math.min(accuracy, def.accuracy ?? 100);
    elements.push(def.element);
  }

  if (primaryCount === 0) {
    return {
      ok: false,
      error: "Armas adicionais (+) só podem ser usadas junto com uma arma principal."
    };
  }

  const maxPrimary = player.buffs.includes("adrenaline") ? 2 : 1;
  if (primaryCount > maxPrimary) {
    return {
      ok: false,
      error:
        maxPrimary > 1
          ? "Mesmo com Adrenalina, você pode combinar no máximo 2 armas principais."
          : "Só é possível combinar 1 arma principal com armas adicionais (+)."
    };
  }

  if (player.mp < totalMpCost) {
    return {
      ok: false,
      error: `MP insuficiente para este ataque (precisa de ${totalMpCost} MP).`
    };
  }

  return {
    ok: true,
    defs: res.defs,
    power,
    element: combineAttackElements(elements),
    accuracy,
    isAoe,
    totalMpCost,
    primaryCount,
    ignoreElementBonus,
    economyDamage
  };
}

export function validateDefenseSelection(
  player: PlayerState,
  cardUids: string[],
  pendingAction: PendingAction,
  registry: CardRegistry
): { ok: true; defs: CardDefinition[] } | { ok: false; error: string } {
  if (cardUids.length === 0) {
    return { ok: true, defs: [] };
  }
  if (player.statuses.includes("flash") && cardUids.length > 1) {
    return { ok: false, error: "Sob Clarão (Flash), você só pode usar 1 carta de defesa." };
  }
  const res = getCardsFromUids(player, cardUids, registry);
  if ("error" in res) return { ok: false, error: res.error };

  const hasReflect = res.defs.some(isAnyReflector);
  if (hasReflect && res.defs.length > 1) {
    return { ok: false, error: "Cartas de reflexão devem ser usadas sozinhas." };
  }

  if (pendingAction.kind === "sell" || pendingAction.kind === "buy" || pendingAction.kind === "enemy_sundry") {
    if (!res.defs.every(isReflectAll)) {
      const label =
        pendingAction.kind === "sell"
          ? "Vender (Sell)"
          : pendingAction.kind === "buy"
            ? "Comprar (Buy)"
            : "itens inimigos";
      return { ok: false, error: `Apenas o Super Espelho pode refletir ${label}.` };
    }
    return { ok: true, defs: res.defs };
  }

  if (pendingAction.kind === "status_miracle") {
    if (res.defs.length > 1) {
      return { ok: false, error: "Use apenas 1 carta para bloquear ou refletir este milagre." };
    }
    const def = res.defs[0];
    if (def.type !== "armor") {
      return { ok: false, error: `${def.name} não é uma armadura.` };
    }
    if (!isReflectAll(def) && !isCrackedMirror(def) && !isBlockMiracle(def)) {
      return {
        ok: false,
        error: "Use Super Espelho, Escudo Rachado ou Escudo do Céu contra este milagre."
      };
    }
    return { ok: true, defs: res.defs };
  }

  for (const def of res.defs) {
    if (def.type !== "armor") {
      return { ok: false, error: `${def.name} não é uma armadura.` };
    }
    if (pendingAction.kind === "miracle" && isBlockMiracle(def)) {
      continue;
    }
    if (pendingAction.kind === "miracle" && isBounceAttack(def) && !isReflectAll(def) && !isCrackedMirror(def)) {
      return {
        ok: false,
        error: "Escudo Espelhado só reflete ataques de arma. Use Super Espelho para milagres."
      };
    }
    if (!canArmorBlockElement(def, pendingAction.element)) {
      return {
        ok: false,
        error: `${def.name} não bloqueia o elemento ${ELEMENT_LABELS[pendingAction.element]}.`
      };
    }
  }

  return { ok: true, defs: res.defs };
}

export function executeTriggers(
  state: GameState,
  triggers: TriggerDefinition[],
  event: TriggerDefinition["event"],
  source: PlayerState,
  target: PlayerState,
  finalDamage: number,
  registry: CardRegistry,
  rng: Rng,
  extra?: { mpSpent?: number }
): void {
  for (const trigger of triggers) {
    if (trigger.event !== event) continue;
    if (trigger.chance !== undefined && rng() >= trigger.chance) continue;

    switch (trigger.effect) {
      case "heal_hp": {
        const amount = typeof trigger.value === "number" ? trigger.value : 0;
        if (target.alive && amount > 0) {
          target.hp += amount;
          recordHealStat(state, source.id, amount);
          appendLog(state, "heal", `${target.name} recuperou ${amount} HP!`, {
            playerId: target.id,
            amount
          });
        }
        break;
      }
      case "heal_mp": {
        const amount = typeof trigger.value === "number" ? trigger.value : 0;
        if (target.alive && amount > 0) {
          target.mp += amount;
          appendLog(state, "mp", `${target.name} recuperou ${amount} MP!`, {
            playerId: target.id,
            amount
          });
        }
        break;
      }
      case "gain_yen": {
        const amount = typeof trigger.value === "number" ? trigger.value : 0;
        if (target.alive && amount > 0) {
          target.yen += amount;
          appendLog(state, "yen", `${target.name} ganhou ¥${amount}!`, {
            playerId: target.id,
            amount
          });
        }
        break;
      }
      case "cure_all": {
        if (target.alive) {
          const cured = cureAllStatuses(target);
          appendLog(
            state,
            "cleanse",
            cured
              ? `${target.name} teve todas as doenças e status curados!`
              : `${target.name} já estava livre de doenças e status.`,
            { playerId: target.id }
          );
        }
        break;
      }
      case "drain_hp": {
        const amount = trigger.value === "final_damage" ? finalDamage : Number(trigger.value ?? 0);
        if (source.alive && amount > 0) {
          source.hp += amount;
          recordHealStat(state, source.id, amount);
          appendLog(state, "heal", `${source.name} absorveu ${amount} HP!`, {
            playerId: source.id,
            amount
          });
        }
        break;
      }
      case "inflict_disease": {
        const stage = (trigger.status as DiseaseStage | undefined) ?? "cold";
        if (event === "on_defend_damaged") {
          applyDisease(state, source, stage);
        } else {
          applyDisease(state, target, stage);
        }
        break;
      }
      case "inflict_status": {
        const status = trigger.status as TacticalStatus | undefined;
        if (!status) break;
        if (event === "on_defend_damaged") {
          applyTacticalStatus(state, source, status);
        } else {
          applyTacticalStatus(state, target, status);
        }
        break;
      }
      case "counter_damage": {
        const amount = typeof trigger.value === "number" ? trigger.value : 0;
        if (source.alive && amount > 0) {
          source.hp -= amount;
          recordDamageStat(state, target.id, amount);
          appendLog(
            state,
            "counter",
            `Contra-ataque! ${target.name} causou ${amount} de dano em ${source.name}!`,
            { attackerId: source.id, defenderId: target.id, amount }
          );
          if (!markKoIfDead(state, source, "Contra-ataque", target.id)) {
            maybeDismissGuardianOnDamage(state, source, registry, rng);
          }
        }
        break;
      }
      case "steal_mp_from_damage": {
        const mult = typeof trigger.value === "number" ? trigger.value : 1;
        const desired = finalDamage * mult;
        const stolen = Math.min(source.mp, desired);
        if (stolen > 0) {
          source.mp -= stolen;
          target.mp += stolen;
          appendLog(
            state,
            "drain_mp",
            `${target.name} drenou ${stolen} MP de ${source.name}!`,
            { attackerId: source.id, defenderId: target.id, amount: stolen }
          );
        }
        break;
      }
      case "summon_guardian": {
        summonGuardian(state, target, registry, rng);
        break;
      }
      case "trigger_phenomenon": {
        triggerPhenomenon(state, registry, rng);
        break;
      }
      case "refund_mp_half": {
        const spent = extra?.mpSpent ?? 0;
        const refund = Math.floor(spent / 2);
        if (source.alive && refund > 0) {
          source.mp += refund;
          appendLog(state, "mp", `Eco! ${source.name} recuperou ${refund} MP!`, {
            playerId: source.id,
            amount: refund
          });
        }
        break;
      }
      case "chance_discard_self": {
        const count = Math.min(source.hand.length, Math.max(1, Number(trigger.value ?? 1)));
        if (count > 0) {
          for (let i = 0; i < count; i++) {
            const idx = Math.floor(rng() * source.hand.length);
            source.hand.splice(idx, 1);
          }
          appendLog(
            state,
            "discard",
            `Instabilidade do vácuo! ${source.name} descartou ${count} carta(s) aleatória(s).`,
            { playerId: source.id, amount: count }
          );
        }
        break;
      }
      case "steal_yen_from_damage": {
        const mult = typeof trigger.value === "number" ? trigger.value : 1;
        const stolen = Math.min(target.yen, finalDamage * mult);
        if (stolen > 0) {
          target.yen -= stolen;
          source.yen += stolen;
          appendLog(
            state,
            "yen",
            `${source.name} saqueou ¥${stolen} de ${target.name}!`,
            { sourceId: source.id, targetId: target.id, amount: stolen }
          );
        }
        break;
      }
      case "draw_cards": {
        const count = Math.max(1, Number(trigger.value ?? 1));
        const drawn = drawCards(state, target, count, registry, rng, true);
        if (drawn.length > 0) {
          appendLog(state, "draw", `${target.name} comprou ${drawn.length} carta(s)!`, {
            playerId: target.id,
            amount: drawn.length
          });
        }
        break;
      }
      case "war_tax": {
        const fee = typeof trigger.value === "number" ? trigger.value : 6;
        const alive = state.players.filter((p) => p.alive);
        for (const payer of alive) {
          if (payer.yen >= fee) {
            payer.yen -= fee;
            appendLog(state, "yen", `Imposto de Guerra: ${payer.name} pagou ¥${fee}.`, {
              playerId: payer.id,
              amount: fee
            });
          } else {
            const paid = payer.yen;
            payer.yen = 0;
            const others = alive.filter((p) => p.id !== payer.id);
            if (others.length > 0 && payer.hand.length > 0) {
              const poorest = others.reduce((min, cur) => (cur.yen < min.yen ? cur : min), others[0]);
              const idx = Math.floor(rng() * payer.hand.length);
              const [card] = payer.hand.splice(idx, 1);
              if (poorest.hand.length < MAX_HAND_SIZE) {
                poorest.hand.push(card);
                appendLog(
                  state,
                  "war_tax",
                  `Imposto de Guerra: ${payer.name} pagou ¥${paid} e cedeu 1 carta para ${poorest.name}!`,
                  { payerId: payer.id, recipientId: poorest.id }
                );
              } else {
                appendLog(
                  state,
                  "war_tax",
                  `Imposto de Guerra: ${payer.name} pagou ¥${paid} e descartou 1 carta!`,
                  { payerId: payer.id }
                );
              }
            } else {
              appendLog(
                state,
                "yen",
                `Imposto de Guerra: ${payer.name} pagou tudo o que tinha (¥${paid}).`,
                { playerId: payer.id, amount: paid }
              );
            }
          }
        }
        break;
      }
      case "swap_hp_mp": {
        if (target.isBoss) {
          appendLog(
            state,
            "status",
            `Imunidade! ${target.name} é imune à Troca Equivalente!`,
            { targetId: target.id }
          );
          break;
        }
        if (source.id !== target.id && source.alive && target.alive) {
          const sHp = source.hp;
          const sMp = source.mp;
          source.hp = target.hp;
          source.mp = target.mp;
          target.hp = sHp;
          target.mp = sMp;
          appendLog(
            state,
            "swap",
            `Troca Equivalente! ${source.name} e ${target.name} trocaram HP e MP atuais!`,
            { sourceId: source.id, targetId: target.id }
          );
        }
        break;
      }
      case "random_status_all": {
        const pool: ("cold" | TacticalStatus)[] = ["cold", "fog", "flash", "dream", "silence"];
        const chosen = pool[Math.floor(rng() * pool.length)];
        const alive = state.players.filter((p) => p.alive);
        for (const p of alive) {
          if (chosen === "cold") {
            applyDisease(state, p, "cold");
          } else {
            applyTacticalStatus(state, p, chosen);
          }
        }
        break;
      }
      case "leaky_pouch": {
        if (source.id === target.id) {
          const drawn = drawCards(state, source, 2, registry, rng, true);
          appendLog(
            state,
            "draw",
            `${source.name} abriu a Bolsa Furada e comprou ${drawn.length} carta(s)!`,
            { playerId: source.id, amount: drawn.length }
          );
        } else if (target.alive && target.hand.length < MAX_HAND_SIZE) {
          target.hand.push({
            uid: `c_${state.nextUid++}`,
            cardId: "custom_bolsa_furada"
          });
          appendLog(
            state,
            "status",
            `${source.name} enfiou uma Bolsa Furada na mão de ${target.name}!`,
            { sourceId: source.id, targetId: target.id }
          );
        } else {
          appendLog(
            state,
            "hand_full",
            `A mão de ${target.name} está cheia — a Bolsa Furada caiu no chão!`
          );
        }
        break;
      }
      case "grant_adrenaline": {
        if (target.alive && !target.buffs.includes("adrenaline")) {
          target.buffs.push("adrenaline");
        }
        appendLog(
          state,
          "buff",
          `${target.name} entrou em Adrenalina! Pode combinar 2 armas principais neste turno.`,
          { playerId: target.id, buff: "adrenaline" }
        );
        break;
      }
      case "mercenary_guardian": {
        summonGuardian(state, target, registry, rng);
        break;
      }
      case "lose_yen": {
        const desired = typeof trigger.value === "number" ? trigger.value : 1;
        const lost = Math.min(target.yen, desired);
        if (lost > 0) {
          target.yen -= lost;
          appendLog(
            state,
            "yen",
            `Bolsa Furada! ${target.name} perdeu ¥${lost} no início do turno.`,
            { playerId: target.id, amount: lost }
          );
        }
        break;
      }
      case "drain_gold_or_hp": {
        // Handled directly via the economy_damage tag in resolveDefenseInternal
        break;
      }
      case "self_damage": {
        const amount = Math.max(1, Number(trigger.value ?? 1));
        if (source.alive && source.hp > 1) {
          const applied = Math.min(amount, source.hp - 1);
          source.hp -= applied;
          appendLog(state, "recoil", `Recuo! ${source.name} perdeu ${applied} HP.`, {
            playerId: source.id,
            amount: applied
          });
          maybeDismissGuardianOnDamage(state, source, registry, rng);
        }
        break;
      }
      case "steal_mp_on_hit": {
        const desired = Math.max(1, Number(trigger.value ?? 1));
        const stolen = Math.min(target.mp, desired);
        if (stolen > 0 && source.id !== target.id) {
          target.mp -= stolen;
          source.mp += stolen;
          appendLog(
            state,
            "drain_mp",
            `${source.name} drenou ${stolen} MP de ${target.name}!`,
            { sourceId: source.id, targetId: target.id, amount: stolen }
          );
        }
        break;
      }
      case "discard_enemy_card": {
        const count = Math.min(target.hand.length, Math.max(1, Number(trigger.value ?? 1)));
        if (count > 0 && target.alive) {
          for (let i = 0; i < count; i++) {
            const idx = Math.floor(rng() * target.hand.length);
            target.hand.splice(idx, 1);
          }
          appendLog(
            state,
            "discard",
            `${target.name} descartou ${count} carta(s) aleatória(s)!`,
            { playerId: target.id, amount: count }
          );
        }
        break;
      }
      case "heal_defender_hp": {
        const amount = Math.max(0, Number(trigger.value ?? 0));
        if (target.alive && amount > 0) {
          target.hp += amount;
          recordHealStat(state, target.id, amount);
          appendLog(state, "heal", `${target.name} recuperou ${amount} HP ao defender!`, {
            playerId: target.id,
            amount
          });
        }
        break;
      }
      case "heal_defender_mp": {
        const amount = Math.max(0, Number(trigger.value ?? 0));
        if (target.alive && amount > 0) {
          target.mp += amount;
          appendLog(state, "mp", `${target.name} recuperou ${amount} MP ao defender!`, {
            playerId: target.id,
            amount
          });
        }
        break;
      }
      case "gain_defender_yen": {
        const amount = Math.max(0, Number(trigger.value ?? 0));
        if (target.alive && amount > 0) {
          target.yen += amount;
          appendLog(state, "yen", `${target.name} recebeu ¥${amount} ao defender!`, {
            playerId: target.id,
            amount
          });
        }
        break;
      }
      case "drain_all_enemies_yen": {
        const desired = Math.max(1, Number(trigger.value ?? 3));
        let total = 0;
        for (const p of state.players) {
          if (!p.alive || areAllies(state, source, p)) continue;
          const stolen = Math.min(p.yen, desired);
          if (stolen > 0) {
            p.yen -= stolen;
            total += stolen;
          }
        }
        if (total > 0 && source.alive) {
          source.yen += total;
          appendLog(
            state,
            "yen",
            `${source.name} arrecadou ¥${total} dos inimigos!`,
            { sourceId: source.id, amount: total }
          );
        }
        break;
      }
      default:
        break;
    }
  }
}

export function extractEffectBadges(events: CombatEvent[]): string[] {
  const badges: string[] = [];
  const push = (badge: string) => {
    if (!badges.includes(badge) && badges.length < 4) {
      badges.push(badge);
    }
  };

  for (const ev of events) {
    const data = ev.data ?? {};
    switch (ev.type) {
      case "heal": {
        const amount = Number(data.amount ?? 0);
        push(amount > 0 ? `💚 +${amount} HP` : "💚 Cura HP");
        break;
      }
      case "mp": {
        const amount = Number(data.amount ?? 0);
        push(amount > 0 ? `💙 +${amount} MP` : amount < 0 ? `💙 ${amount} MP` : "💙 MP");
        break;
      }
      case "yen": {
        const amount = Number(data.amount ?? 0);
        if (ev.message.includes("pagou") || ev.message.includes("perdeu")) {
          push(amount > 0 ? `💸 -$${amount}` : "💸 Perdeu $");
        } else {
          push(amount > 0 ? `💰 +$${amount}` : "💰 $");
        }
        break;
      }
      case "cleanse":
        push("✨ Purificado");
        break;
      case "disease": {
        const key = String(data.disease ?? "cold") as DiseaseStage;
        const label = DISEASE_LABELS[key] ?? key;
        push(`🤒 ${label}`);
        break;
      }
      case "status": {
        if (typeof data.status === "string") {
          const key = data.status as TacticalStatus;
          const label = STATUS_LABELS[key] ?? key;
          const icon = key === "fog" ? "🌫" : key === "flash" ? "⚡" : key === "dream" ? "💤" : "🤐";
          push(`${icon} ${label}`);
        } else if (ev.message.includes("Bolsa Furada")) {
          push("👜 Bolsa Furada");
        } else if (ev.message.includes("Imunidade")) {
          push("🛡 Imune");
        }
        break;
      }
      case "buff":
        push("⚡ Adrenalina");
        break;
      case "draw": {
        const amount = Number(data.amount ?? 1);
        push(`🃏 +${amount} ${amount === 1 ? "carta" : "cartas"}`);
        break;
      }
      case "swap":
        push("🔄 HP/MP Trocados");
        break;
      case "guardian_summon":
        push("🛡 Guardião Invocado");
        break;
      case "guardian":
        push("🛡 Guardião");
        break;
      case "devil":
        push("😈 Demônio");
        break;
      case "phenomenon":
        push("🌪 Fenômeno");
        break;
      case "counter": {
        const amount = Number(data.amount ?? 0);
        push(amount > 0 ? `💥 Contra -${amount}` : "💥 Contra-ataque");
        break;
      }
      case "war_tax":
        push("💸 Imposto");
        break;
      case "discard": {
        const amount = Number(data.amount ?? 1);
        push(amount > 1 ? `🗑 -${amount} cartas` : "🗑 Descartou");
        break;
      }
      case "drain_mp": {
        const amount = Number(data.amount ?? 0);
        push(amount > 0 ? `💙 Drenou ${amount} MP` : "💙 Drenou MP");
        break;
      }
      case "recoil": {
        const amount = Number(data.amount ?? 0);
        push(amount > 0 ? `🩸 Recuo -${amount}` : "🩸 Recuo");
        break;
      }
      default:
        break;
    }
  }

  return badges;
}

export function resolveDefenseInternal(
  state: GameState,
  defender: PlayerState,
  cardUids: string[],
  redirectTargetId: string | undefined,
  registry: CardRegistry,
  rng: Rng
): { ok: true; bounced: boolean; awaitingBuy?: boolean } | { ok: false; error: string } {
  const pending = state.pendingAction;
  if (!pending) {
    return { ok: false, error: "Não há ação aguardando defesa." };
  }
  const validation = validateDefenseSelection(defender, cardUids, pending, registry);
  if (!validation.ok) return validation;

  const source = state.players.find((p) => p.id === pending.sourceId);
  if (!source) {
    return { ok: false, error: "Atacante não encontrado." };
  }

  const logStartIdx = state.log.length;
  const resolutionKind =
    pending.kind === "status_miracle"
      ? "miracle"
      : pending.kind === "enemy_sundry"
        ? "sundry"
        : pending.kind;

  // Consume selected armor cards from defender's hand
  const usedArmors = validation.defs;
  for (const uid of cardUids) {
    removeCardByUid(defender, uid);
  }

  // Handle reflection (Cracked Mirror reflects elemental/miracle, doubles neutral physical!)
  let damageMultiplier = 1;
  const reflector = usedArmors.find(isAnyReflector);
  if (reflector) {
    if (isCrackedMirror(reflector) && pending.kind === "attack" && pending.element === "none") {
      damageMultiplier = 2;
      appendLog(
        state,
        "defend",
        `TRINCADO! ${reflector.name} falhou contra ataque físico neutro e DOBROU o dano!`,
        { defenderId: defender.id, cardId: reflector.id }
      );
    } else {
      if (pending.bounceCount >= MAX_BOUNCE_COUNT) {
        appendLog(
          state,
          "bounce_limit",
          `O ataque se dissipou após ${MAX_BOUNCE_COUNT} reflexões consecutivas!`
        );
        if (usedArmors.length > 0 && defender.alive) {
          drawCards(state, defender, usedArmors.length, registry, rng);
        }
        return { ok: true, bounced: false };
      }

      const validRedirect =
        redirectTargetId &&
        redirectTargetId !== defender.id &&
        state.players.some((p) => p.id === redirectTargetId && p.alive)
          ? redirectTargetId
          : source.alive && source.id !== defender.id && !areAllies(state, defender, source)
            ? source.id
            : state.players.find((p) => p.alive && !areAllies(state, defender, p))?.id ??
              state.players.find((p) => p.alive && p.id !== defender.id)?.id ??
              null;

      if (!validRedirect) {
        if (usedArmors.length > 0 && defender.alive) {
          drawCards(state, defender, usedArmors.length, registry, rng);
        }
        return { ok: true, bounced: false };
      }

      const newTarget = state.players.find((p) => p.id === validRedirect)!;
      if (state.stats[defender.id]) {
        state.stats[defender.id].reflections += 1;
      }
      const nextBounce = pending.bounceCount + 1;
      appendLog(
        state,
        "reflect",
        `${defender.name} usou ${reflector.name} e refletiu a ação para ${newTarget.name}!`,
        {
          defenderId: defender.id,
          newTargetId: newTarget.id,
          cardId: reflector.id,
          bounceCount: nextBounce
        }
      );

      if (usedArmors.length > 0 && defender.alive) {
        drawCards(state, defender, usedArmors.length, registry, rng);
      }

      state.lastResolution = {
        id: state.nextUid++,
        kind: resolutionKind,
        attackerId: source.id,
        defenderId: defender.id,
        attackCardIds: pending.kind === "sell" && pending.offeredCardId ? [pending.offeredCardId] : [...pending.cardIds],
        defenseCardIds: usedArmors.map((a) => a.id),
        attackElement: pending.element,
        attackPower: pending.power,
        defensePower: 0,
        outcome: "reflect",
        finalDamage: 0,
        summary: `${defender.name} refletiu com ${reflector.name} para ${newTarget.name}!`,
        targetIds: [defender.id, newTarget.id],
        effectBadges: ["🪞 Refletido"],
        ...(pending.guardianId
          ? { guardianId: pending.guardianId, guardianMoveName: pending.guardianMoveName }
          : {})
      };

      state.pendingAction = {
        ...pending,
        sourceId: defender.id,
        currentDefenderId: newTarget.id,
        defenderQueue: pending.defenderQueue,
        bounceCount: nextBounce
      };
      return { ok: true, bounced: true };
    }
  }

  // Handle Sell (if not reflected)
  if (pending.kind === "sell") {
    const price = pending.price ?? 0;
    const offeredDef = pending.offeredCardId ? registry.cardsById[pending.offeredCardId] : undefined;
    const seller = state.players.find((p) => p.id === pending.originSourceId);

    const paidYen = Math.min(defender.yen, price);
    defender.yen -= paidYen;
    if (seller && seller.alive) {
      seller.yen += paidYen;
    }

    let remaining = price - paidYen;
    let paidMp = 0;
    let paidHp = 0;

    if (remaining > 0) {
      paidMp = Math.min(defender.mp, remaining);
      defender.mp -= paidMp;
      remaining -= paidMp;
    }
    if (remaining > 0) {
      paidHp = remaining;
      defender.hp -= paidHp;
    }

    if (pending.offeredCardId && defender.alive && defender.hp > 0) {
      if (defender.hand.length < MAX_HAND_SIZE) {
        defender.hand.push({
          uid: pending.offeredCardUid ?? `c_${state.nextUid++}`,
          cardId: pending.offeredCardId
        });
      }
    }

    const parts = [`¥${paidYen}`];
    if (paidMp > 0) parts.push(`${paidMp} MP`);
    if (paidHp > 0) parts.push(`${paidHp} HP`);

    appendLog(
      state,
      "trade_sell_resolved",
      `${defender.name} foi forçado a comprar ${offeredDef?.name ?? "carta"} por ${parts.join(" + ")}!`,
      { defenderId: defender.id, sellerId: seller?.id, paidYen, paidMp, paidHp }
    );

    state.lastResolution = {
      id: state.nextUid++,
      kind: "sell",
      attackerId: seller?.id ?? source.id,
      defenderId: defender.id,
      attackCardIds: pending.offeredCardId ? [pending.offeredCardId] : [...pending.cardIds],
      defenseCardIds: [],
      attackElement: "none",
      attackPower: price,
      defensePower: 0,
      outcome: "sell_paid",
      finalDamage: paidHp,
      summary: `${defender.name} pagou ${parts.join(" + ")} por ${offeredDef?.name ?? "carta"}!`,
      targetIds: [defender.id],
      effectBadges: [parts.join(" · ")]
    };

    if (!markKoIfDead(state, defender, "Dívida de Venda", seller?.id) && paidHp > 0) {
      maybeDismissGuardianOnDamage(state, defender, registry, rng);
    }
    return { ok: true, bounced: false };
  }

  // Handle Buy (if not reflected): reveal a random card from defender for current buyer
  if (pending.kind === "buy") {
    const buyer = state.players.find((p) => p.id === pending.sourceId);
    if (!buyer || !buyer.alive || defender.hand.length === 0) {
      appendLog(
        state,
        "trade_buy",
        `${defender.name} não tinha cartas para Comprar.`
      );
      state.lastResolution = {
        id: state.nextUid++,
        kind: "buy",
        attackerId: pending.sourceId,
        defenderId: defender.id,
        attackCardIds: [...pending.cardIds],
        defenseCardIds: [],
        attackElement: "none",
        attackPower: pending.price ?? 5,
        defensePower: 0,
        outcome: "effect",
        finalDamage: 0,
        summary: `${defender.name} não tinha cartas para Comprar.`,
        targetIds: [defender.id]
      };
      return { ok: true, bounced: false };
    }

    const revealIdx = Math.floor(rng() * defender.hand.length);
    const revealed = defender.hand[revealIdx];
    const revealedDef = registry.cardsById[revealed.cardId];
    const price = revealedDef?.price ?? 5;

    appendLog(
      state,
      "trade_buy_reveal",
      `${buyer.name} revelou uma carta de ${defender.name} (¥${price}).`,
      { buyerId: buyer.id, sellerId: defender.id, price }
    );

    state.pendingTradeBuy = {
      buyerId: buyer.id,
      sellerId: defender.id,
      revealedCardUid: revealed.uid,
      revealedCardId: revealed.cardId,
      price
    };
    state.pendingAction = null;
    state.phase = "awaiting_trade_buy";
    return { ok: true, bounced: false, awaitingBuy: true };
  }

  // Handle Miracle-blocking armor (Escudo do Céu) against offensive or status miracles
  const originSource =
    state.players.find((p) => p.id === pending.originSourceId) ?? source;
  if (
    (pending.kind === "miracle" || pending.kind === "status_miracle") &&
    usedArmors.some(isBlockMiracle)
  ) {
    const armorNames = usedArmors.map((a) => a.name).join(" + ");
    appendLog(
      state,
      "blocked",
      `${defender.name} bloqueou o milagre com ${armorNames}!`,
      { defenderId: defender.id, sourceId: source.id }
    );
    state.lastResolution = {
      id: state.nextUid++,
      kind: "miracle",
      attackerId: source.id,
      defenderId: defender.id,
      attackCardIds: [...pending.cardIds],
      defenseCardIds: usedArmors.map((a) => a.id),
      attackElement: pending.element,
      attackPower: pending.power,
      defensePower: usedArmors.reduce((sum, a) => sum + a.power, 0),
      outcome: "blocked",
      finalDamage: 0,
      summary: `${defender.name} bloqueou o milagre com ${armorNames}!`,
      targetIds: [defender.id],
      ...(pending.guardianId
        ? { guardianId: pending.guardianId, guardianMoveName: pending.guardianMoveName }
        : {})
    };
    executeTriggers(state, pending.triggers, "on_blocked", originSource, defender, 0, registry, rng, {
      mpSpent: pending.mpSpent
    });
    if (usedArmors.length > 0 && defender.alive) {
      drawCards(state, defender, usedArmors.length, registry, rng);
    }
    return { ok: true, bounced: false };
  }

  // Handle status miracles & enemy-targeted sundries (not reflected / not blocked)
  if (pending.kind === "status_miracle" || pending.kind === "enemy_sundry") {
    const effectiveAccuracy =
      pending.kind === "status_miracle" && source.statuses.includes("fog")
        ? Math.max(25, pending.accuracy - 25)
        : pending.accuracy;

    const hitRoll = pending.accuracyConfirmed ? 0 : rng() * 100;
    if (!pending.accuracyConfirmed && effectiveAccuracy < 100 && hitRoll >= effectiveAccuracy) {
      appendLog(
        state,
        "miss",
        `O efeito de ${source.name} contra ${defender.name} errou! (${effectiveAccuracy}% de precisão)`,
        { sourceId: source.id, defenderId: defender.id, accuracy: effectiveAccuracy }
      );
      state.lastResolution = {
        id: state.nextUid++,
        kind: pending.kind === "enemy_sundry" ? "sundry" : "miracle",
        attackerId: source.id,
        defenderId: defender.id,
        attackCardIds: [...pending.cardIds],
        defenseCardIds: [],
        attackElement: pending.element,
        attackPower: 0,
        defensePower: 0,
        outcome: "miss",
        finalDamage: 0,
        summary: `${source.name} errou o efeito em ${defender.name}!`,
        targetIds: [defender.id],
        effectBadges: extractEffectBadges(state.log.slice(logStartIdx)),
        ...(pending.guardianId
          ? { guardianId: pending.guardianId, guardianMoveName: pending.guardianMoveName }
          : {})
      };
      return { ok: true, bounced: false };
    }

    const actor = state.players.find((p) => p.id === pending.sourceId) ?? originSource;
    const cardDef = pending.cardIds[0] ? registry.cardsById[pending.cardIds[0]] : undefined;
    executeTriggers(state, pending.triggers, "on_play", actor, defender, 0, registry, rng);
    state.lastResolution = {
      id: state.nextUid++,
      kind: pending.kind === "enemy_sundry" ? "sundry" : "miracle",
      attackerId: actor.id,
      defenderId: defender.id,
      attackCardIds: [...pending.cardIds],
      defenseCardIds: [],
      attackElement: pending.element,
      attackPower: 0,
      defensePower: 0,
      outcome: "effect",
      finalDamage: 0,
      summary: `${actor.name} aplicou ${cardDef?.name ?? "efeito"} em ${defender.name}!`,
      targetIds: [defender.id],
      effectBadges: extractEffectBadges(state.log.slice(logStartIdx)),
      ...(pending.guardianId
        ? { guardianId: pending.guardianId, guardianMoveName: pending.guardianMoveName }
        : {})
    };
    return { ok: true, bounced: false };
  }

  // Normal attack / offensive miracle resolution
  const effectiveAccuracy = source.statuses.includes("fog")
    ? Math.max(25, pending.accuracy - 25)
    : pending.accuracy;

  const hitRoll = pending.accuracyConfirmed ? 0 : rng() * 100;
  if (!pending.accuracyConfirmed && effectiveAccuracy < 100 && hitRoll >= effectiveAccuracy) {
    appendLog(
      state,
      "miss",
      `O ataque de ${source.name} contra ${defender.name} errou! (${effectiveAccuracy}% de precisão)`,
      { sourceId: source.id, defenderId: defender.id, accuracy: effectiveAccuracy }
    );
    state.lastResolution = {
      id: state.nextUid++,
      kind: resolutionKind,
      attackerId: source.id,
      defenderId: defender.id,
      attackCardIds: [...pending.cardIds],
      defenseCardIds: usedArmors.map((a) => a.id),
      attackElement: pending.element,
      attackPower: pending.power,
      defensePower: usedArmors.reduce((sum, a) => sum + a.power, 0),
      outcome: "miss",
      finalDamage: 0,
      summary: `${source.name} errou o ataque em ${defender.name}!`,
      targetIds: [defender.id],
      effectBadges: extractEffectBadges(state.log.slice(logStartIdx)),
      ...(pending.guardianId
        ? { guardianId: pending.guardianId, guardianMoveName: pending.guardianMoveName }
        : {})
    };
    if (usedArmors.length > 0 && defender.alive) {
      drawCards(state, defender, usedArmors.length, registry, rng);
    }
    return { ok: true, bounced: false };
  }

  const halveDamage = usedArmors.some((a) => a.tags.includes("halve_damage_redraw"));
  const hasGlassThorns = usedArmors.some((a) => a.tags.includes("glass_thorns"));
  const basePower = pending.power * damageMultiplier;
  const effectivePower = halveDamage ? Math.floor(basePower / 2) : basePower;

  const totalDefense = usedArmors.reduce(
    (sum, a) => sum + (pending.ignoreElementBonus && a.element !== "none" ? 0 : a.power),
    0
  );
  const finalDamage = Math.max(0, effectivePower - totalDefense);

  if (usedArmors.length > 0) {
    const armorNames = usedArmors.map((a) => a.name).join(" + ");
    appendLog(
      state,
      "defend",
      halveDamage
        ? `${defender.name} usou ${armorNames}: reduziu o ataque para ${effectivePower} ATK e reembaralhou a mão!`
        : `${defender.name} defendeu com ${armorNames} (${totalDefense} DEF vs ${effectivePower} ATK).`,
      { defenderId: defender.id, totalDefense, power: effectivePower }
    );
    for (const armor of usedArmors) {
      executeTriggers(state, armor.triggers, "on_defend", originSource, defender, finalDamage, registry, rng);
    }
  }

  if (finalDamage === 0) {
    appendLog(
      state,
      "blocked",
      `${defender.name} bloqueou totalmente o ataque!`,
      { defenderId: defender.id, sourceId: source.id }
    );
    state.lastResolution = {
      id: state.nextUid++,
      kind: resolutionKind,
      attackerId: source.id,
      defenderId: defender.id,
      attackCardIds: [...pending.cardIds],
      defenseCardIds: usedArmors.map((a) => a.id),
      attackElement: pending.element,
      attackPower: effectivePower,
      defensePower: totalDefense,
      outcome: "blocked",
      finalDamage: 0,
      summary: `${defender.name} bloqueou totalmente (${totalDefense} DEF vs ${effectivePower} ATK)!`,
      targetIds: [defender.id],
      ...(pending.guardianId
        ? { guardianId: pending.guardianId, guardianMoveName: pending.guardianMoveName }
        : {})
    };
    executeTriggers(state, pending.triggers, "on_blocked", originSource, defender, 0, registry, rng, {
      mpSpent: pending.mpSpent
    });
    if (hasGlassThorns && totalDefense > effectivePower && originSource.alive) {
      const thornDamage = totalDefense - effectivePower;
      originSource.hp -= thornDamage;
      recordDamageStat(state, defender.id, thornDamage);
      appendLog(
        state,
        "counter",
        `Espinhos de Vidro! ${defender.name} devolveu ${thornDamage} de dano verdadeiro em ${originSource.name}!`,
        { attackerId: originSource.id, defenderId: defender.id, amount: thornDamage }
      );
      if (!markKoIfDead(state, originSource, "Espinhos de Vidro", defender.id)) {
        maybeDismissGuardianOnDamage(state, originSource, registry, rng);
      }
    }
  } else if (pending.element === "dark") {
    if (defender.isBoss) {
      const bossDarkDmg = finalDamage * 4;
      defender.hp -= bossDarkDmg;
      recordDamageStat(state, originSource.id, bossDarkDmg);
      appendLog(
        state,
        "damage",
        `TREVAS vs CHEFE! ${bossDarkDmg} de dano massivo atravessou a defesa de ${defender.name}!`,
        { defenderId: defender.id, sourceId: source.id, finalDamage: bossDarkDmg, element: "dark" }
      );
      state.lastResolution = {
        id: state.nextUid++,
        kind: resolutionKind,
        attackerId: source.id,
        defenderId: defender.id,
        attackCardIds: [...pending.cardIds],
        defenseCardIds: usedArmors.map((a) => a.id),
        attackElement: pending.element,
        attackPower: effectivePower,
        defensePower: totalDefense,
        outcome: "damage",
        finalDamage: bossDarkDmg,
        summary: `TREVAS vs CHEFE! ${bossDarkDmg} de dano em ${defender.name}!`,
        targetIds: [defender.id],
        ...(pending.guardianId
          ? { guardianId: pending.guardianId, guardianMoveName: pending.guardianMoveName }
          : {})
      };
      if (!markKoIfDead(state, defender, "Trevas vs Chefe", originSource.id)) {
        maybeDismissGuardianOnDamage(state, defender, registry, rng);
      }
    } else {
      const lethalDmg = Math.max(0, defender.hp);
      defender.hp = 0;
      recordDamageStat(state, originSource.id, lethalDmg);
      appendLog(
        state,
        "damage",
        `TREVAS! ${finalDamage} de dano atravessou a defesa de ${defender.name} — MORTE INSTANTÂNEA!`,
        { defenderId: defender.id, sourceId: source.id, finalDamage, element: "dark" }
      );
      state.lastResolution = {
        id: state.nextUid++,
        kind: resolutionKind,
        attackerId: source.id,
        defenderId: defender.id,
        attackCardIds: [...pending.cardIds],
        defenseCardIds: usedArmors.map((a) => a.id),
        attackElement: pending.element,
        attackPower: effectivePower,
        defensePower: totalDefense,
        outcome: "dark_ko",
        finalDamage: lethalDmg,
        summary: `TREVAS! ${defender.name} foi eliminado instantaneamente!`,
        targetIds: [defender.id],
        ...(pending.guardianId
          ? { guardianId: pending.guardianId, guardianMoveName: pending.guardianMoveName }
          : {})
      };
      markKoIfDead(state, defender, "Trevas (KO instantâneo)", originSource.id);
    }
  } else if (pending.economyDamage) {
    const paidYen = Math.min(defender.yen, finalDamage);
    defender.yen -= paidYen;
    const hpDamage = finalDamage - paidYen;
    if (hpDamage > 0) {
      defender.hp -= hpDamage;
      recordDamageStat(state, originSource.id, hpDamage);
    }
    const msg =
      hpDamage > 0
        ? `Dívida! ${defender.name} perdeu ¥${paidYen} e sofreu ${hpDamage} de dano no HP!`
        : `Dívida! ${defender.name} perdeu ¥${paidYen} (sem dano ao HP).`;
    appendLog(state, "damage", msg, {
      defenderId: defender.id,
      sourceId: source.id,
      finalDamage,
      paidYen,
      hpDamage,
      element: pending.element
    });
    state.lastResolution = {
      id: state.nextUid++,
      kind: resolutionKind,
      attackerId: source.id,
      defenderId: defender.id,
      attackCardIds: [...pending.cardIds],
      defenseCardIds: usedArmors.map((a) => a.id),
      attackElement: pending.element,
      attackPower: effectivePower,
      defensePower: totalDefense,
      outcome: "damage",
      finalDamage: hpDamage,
      summary: msg,
      targetIds: [defender.id],
      ...(pending.guardianId
        ? { guardianId: pending.guardianId, guardianMoveName: pending.guardianMoveName }
        : {})
    };
    const died =
      hpDamage > 0 ? markKoIfDead(state, defender, `Dívida de ${originSource.name}`, originSource.id) : false;
    if (hpDamage > 0 && !died) {
      maybeDismissGuardianOnDamage(state, defender, registry, rng);
    }
    executeTriggers(state, pending.triggers, "on_hit", originSource, defender, finalDamage, registry, rng);
    if (!died || usedArmors.some((a) => a.tags.includes("ring"))) {
      for (const armor of usedArmors) {
        executeTriggers(
          state,
          armor.triggers,
          "on_defend_damaged",
          originSource,
          defender,
          finalDamage,
          registry,
          rng
        );
      }
    }
  } else {
    defender.hp -= finalDamage;
    recordDamageStat(state, originSource.id, finalDamage);
    appendLog(
      state,
      "damage",
      `${defender.name} sofreu ${finalDamage} de dano (${ELEMENT_LABELS[pending.element]})!`,
      { defenderId: defender.id, sourceId: source.id, finalDamage, element: pending.element }
    );
    state.lastResolution = {
      id: state.nextUid++,
      kind: resolutionKind,
      attackerId: source.id,
      defenderId: defender.id,
      attackCardIds: [...pending.cardIds],
      defenseCardIds: usedArmors.map((a) => a.id),
      attackElement: pending.element,
      attackPower: effectivePower,
      defensePower: totalDefense,
      outcome: "damage",
      finalDamage,
      summary:
        usedArmors.length > 0
          ? `${defender.name} sofreu ${finalDamage} dano (${totalDefense} DEF vs ${effectivePower} ATK).`
          : `${defender.name} sofreu ${finalDamage} dano sem defesa!`,
      targetIds: [defender.id],
      ...(pending.guardianId
        ? { guardianId: pending.guardianId, guardianMoveName: pending.guardianMoveName }
        : {})
    };
    const died = markKoIfDead(state, defender, `Dano de ${originSource.name}`, originSource.id);
    if (!died && finalDamage > 0) {
      maybeDismissGuardianOnDamage(state, defender, registry, rng);
    }

    executeTriggers(state, pending.triggers, "on_hit", originSource, defender, finalDamage, registry, rng);
    if (!died || usedArmors.some((a) => a.tags.includes("ring"))) {
      for (const armor of usedArmors) {
        executeTriggers(
          state,
          armor.triggers,
          "on_defend_damaged",
          originSource,
          defender,
          finalDamage,
          registry,
          rng
        );
      }
    }
  }

  if (halveDamage && defender.alive) {
    const redrawCount = defender.hand.length;
    defender.hand = [];
    if (redrawCount > 0) {
      drawCards(state, defender, redrawCount, registry, rng, true);
    }
  }

  if (usedArmors.length > 0 && defender.alive) {
    drawCards(state, defender, usedArmors.length, registry, rng);
  }

  if (state.lastResolution) {
    state.lastResolution.effectBadges = extractEffectBadges(state.log.slice(logStartIdx));
  }

  return { ok: true, bounced: false };
}
