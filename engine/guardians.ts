import {
  areAllies,
  GUARDIAN_DISMISS_CHANCE,
  GUARDIAN_TRIGGER_CHANCE,
  recordDamageStat,
  recordHealStat,
  type CardRegistry,
  type DiseaseStage,
  type GameState,
  type GuardianMove,
  type PendingAction,
  type PlayerState,
  type Rng,
  type TacticalStatus,
  type TriggerDefinition
} from "./types";
import { appendLog, drawCards } from "./deck";
import { executeTriggers } from "./combat";
import { pickRandom } from "./rng";
import { applyDisease, applyTacticalStatus, cureAllStatuses, markKoIfDead } from "./status";

function pickWeightedMove(moves: GuardianMove[], rng: Rng): GuardianMove | null {
  if (moves.length === 0) return null;
  const totalWeight = moves.reduce((sum, m) => sum + m.weight, 0);
  if (totalWeight <= 0) return moves[0];
  let roll = rng() * totalWeight;
  for (const m of moves) {
    roll -= m.weight;
    if (roll < 0) return m;
  }
  return moves[moves.length - 1];
}

export function summonGuardian(
  state: GameState,
  player: PlayerState,
  registry: CardRegistry,
  rng: Rng,
  guardianId?: string
): void {
  if (registry.guardians.length === 0) return;
  const chosen = guardianId
    ? registry.guardiansById[guardianId]
    : pickRandom(registry.guardians, rng);
  if (!chosen) return;
  player.guardianId = chosen.id;
  appendLog(
    state,
    "guardian_summon",
    `${player.name} invocou ${chosen.name}!`,
    { playerId: player.id, guardianId: chosen.id }
  );
}

/** Authentic God Field rule: taking HP damage gives a 10% chance the host's Guardian leaves. */
export function maybeDismissGuardianOnDamage(
  state: GameState,
  player: PlayerState,
  registry: CardRegistry,
  rng: Rng
): boolean {
  if (!player.alive || !player.guardianId) return false;
  if (rng() >= GUARDIAN_DISMISS_CHANCE) return false;
  const gId = player.guardianId;
  const gName = registry.guardiansById[gId]?.name ?? "Guardião";
  player.guardianId = null;
  appendLog(
    state,
    "guardian_leave",
    `${gName} se assustou com o dano e abandonou ${player.name}!`,
    { playerId: player.id, guardianId: gId }
  );
  return true;
}

export function triggerOpponentsGuardians(
  state: GameState,
  actingPlayerId: string,
  registry: CardRegistry,
  rng: Rng
): PendingAction | null {
  const actor = state.players.find((p) => p.id === actingPlayerId);
  if (!actor) return null;

  for (const owner of state.players) {
    if (!owner.alive || !owner.guardianId || areAllies(state, owner, actor)) {
      continue;
    }
    const guardian = registry.guardiansById[owner.guardianId];
    if (!guardian) continue;

    if (rng() >= GUARDIAN_TRIGGER_CHANCE) {
      continue;
    }

    // Authentic God Field weighted move repertoire
    if (guardian.moves && guardian.moves.length > 0) {
      const move = pickWeightedMove(guardian.moves, rng);
      if (!move) continue;

      const enemies = state.players.filter((p) => p.alive && !areAllies(state, owner, p));
      if (move.kind === "attack") {
        const targets = move.aoe
          ? enemies
          : actor.alive
            ? [actor]
            : enemies.slice(0, 1);
        if (targets.length === 0) continue;

        const triggers: TriggerDefinition[] = [];
        if (move.onHitStatus) {
          triggers.push({ event: "on_hit", effect: "inflict_status", status: move.onHitStatus });
        }
        if (move.drain) {
          triggers.push({ event: "on_hit", effect: "drain_hp", value: "final_damage" });
        }

        const el = move.element ?? guardian.element;
        const acc = move.accuracy ?? 100;
        const pwr = move.power ?? guardian.value;
        appendLog(
          state,
          "guardian",
          `${guardian.name} (${owner.name}) usou ${move.name} (${acc < 100 ? `${acc}% ` : ""}ATK${pwr})${move.aoe ? " em TODOS!" : ` em ${targets[0].name}!`}`,
          {
            ownerId: owner.id,
            targetId: targets[0].id,
            guardianId: guardian.id,
            moveName: move.name
          }
        );

        return {
          kind: "attack",
          sourceId: owner.id,
          originSourceId: owner.id,
          cardIds: [],
          guardianId: guardian.id,
          guardianMoveName: move.name,
          power: pwr,
          element: el,
          accuracy: acc,
          triggers,
          defenderQueue: targets.slice(1).map((t) => t.id),
          currentDefenderId: targets[0].id,
          bounceCount: 0
        };
      }

      if (move.kind === "random_miracle") {
        const miracles = registry.cards.filter((c) => c.type === "miracle");
        const miracle = pickRandom(miracles, rng);
        if (!miracle) continue;

        if (miracle.power > 0) {
          const targets =
            miracle.target === "all_enemies"
              ? enemies
              : actor.alive
                ? [actor]
                : enemies.slice(0, 1);
          if (targets.length === 0) continue;

          appendLog(
            state,
            "guardian",
            `${guardian.name} (${owner.name}) conjurou o Milagre <${miracle.name}>${miracle.target === "all_enemies" ? " em TODOS!" : ` em ${targets[0].name}!`}`,
            {
              ownerId: owner.id,
              targetId: targets[0].id,
              guardianId: guardian.id,
              cardId: miracle.id,
              moveName: miracle.name
            }
          );

          return {
            kind: "miracle",
            sourceId: owner.id,
            originSourceId: owner.id,
            cardIds: [miracle.id],
            guardianId: guardian.id,
            guardianMoveName: miracle.name,
            power: miracle.power,
            element: miracle.element,
            accuracy: miracle.accuracy ?? 100,
            triggers: miracle.triggers,
            defenderQueue: targets.slice(1).map((t) => t.id),
            currentDefenderId: targets[0].id,
            bounceCount: 0
          };
        }

        appendLog(
          state,
          "guardian",
          `${guardian.name} (${owner.name}) conjurou o Milagre <${miracle.name}> de graça!`,
          {
            ownerId: owner.id,
            guardianId: guardian.id,
            cardId: miracle.id,
            moveName: miracle.name
          }
        );

        const oncePerCast = new Set([
          "drain_all_enemies_yen",
          "war_tax",
          "random_status_all",
          "trigger_phenomenon"
        ]);
        if (miracle.target === "self") {
          executeTriggers(state, miracle.triggers, "on_play", owner, owner, 0, registry, rng);
        } else if (miracle.target === "all_players") {
          const aliveAll = state.players.filter((p) => p.alive);
          aliveAll.forEach((p, idx) => {
            const trigs =
              idx === 0 ? miracle.triggers : miracle.triggers.filter((t) => !oncePerCast.has(t.effect));
            executeTriggers(state, trigs, "on_play", owner, p, 0, registry, rng);
          });
        } else {
          const targets = miracle.target === "all_enemies" ? enemies : actor.alive ? [actor] : enemies.slice(0, 1);
          targets.forEach((t, idx) => {
            const trigs =
              idx === 0 ? miracle.triggers : miracle.triggers.filter((t) => !oncePerCast.has(t.effect));
            executeTriggers(state, trigs, "on_play", owner, t, 0, registry, rng);
          });
        }
        continue;
      }

      const val = move.value ?? guardian.value;
      switch (move.kind) {
        case "heal_hp": {
          owner.hp += val;
          recordHealStat(state, owner.id, val);
          appendLog(
            state,
            "guardian",
            `${guardian.name} (${move.name}) curou ${val} HP de ${owner.name}!`,
            { ownerId: owner.id, guardianId: guardian.id, moveName: move.name }
          );
          break;
        }
        case "heal_mp": {
          owner.mp += val;
          appendLog(
            state,
            "guardian",
            `${guardian.name} (${move.name}) restaurou ${val} MP de ${owner.name}!`,
            { ownerId: owner.id, guardianId: guardian.id, moveName: move.name }
          );
          break;
        }
        case "heal_hp_mp": {
          const mpGain = Math.max(1, Math.ceil(val / 2));
          owner.hp += val;
          owner.mp += mpGain;
          recordHealStat(state, owner.id, val);
          appendLog(
            state,
            "guardian",
            `${guardian.name} (${move.name}) restaurou ${val} HP e ${mpGain} MP de ${owner.name}!`,
            { ownerId: owner.id, guardianId: guardian.id, moveName: move.name }
          );
          break;
        }
        case "cleanse_or_heal": {
          if (cureAllStatuses(owner)) {
            appendLog(
              state,
              "guardian",
              `${guardian.name} (${move.name}) purificou todas as doenças e status de ${owner.name}!`,
              { ownerId: owner.id, guardianId: guardian.id, moveName: move.name }
            );
          } else {
            owner.hp += val;
            recordHealStat(state, owner.id, val);
            appendLog(
              state,
              "guardian",
              `${guardian.name} (${move.name}) curou ${val} HP de ${owner.name}!`,
              { ownerId: owner.id, guardianId: guardian.id, moveName: move.name }
            );
          }
          break;
        }
        case "gain_yen": {
          owner.yen += val;
          appendLog(
            state,
            "guardian",
            `${guardian.name} (${move.name}) concedeu ¥${val} a ${owner.name}!`,
            { ownerId: owner.id, guardianId: guardian.id, moveName: move.name }
          );
          break;
        }
        case "steal_yen": {
          const stolen = actor.alive ? Math.min(actor.yen, val) : 0;
          if (stolen > 0) {
            actor.yen -= stolen;
            owner.yen += stolen;
          }
          appendLog(
            state,
            "guardian",
            stolen > 0
              ? `${guardian.name} (${move.name}) cobrou ¥${stolen} de ${actor.name} para ${owner.name}!`
              : `${guardian.name} (${move.name}) tentou cobrar ¥ de ${actor.name}, mas não havia saldo!`,
            { ownerId: owner.id, targetId: actor.id, guardianId: guardian.id, stolen, moveName: move.name }
          );
          break;
        }
        case "gift_opponent_yen": {
          if (!actor.alive) break;
          actor.yen += val;
          appendLog(
            state,
            "guardian",
            `${guardian.name} (${move.name}) deu ¥${val} de presente para ${actor.name}!`,
            { ownerId: owner.id, targetId: actor.id, guardianId: guardian.id, moveName: move.name }
          );
          break;
        }
        case "inflict_status": {
          if (!actor.alive || !move.status) break;
          appendLog(
            state,
            "guardian",
            `${guardian.name} (${move.name}) lançou um status em ${actor.name}!`,
            { ownerId: owner.id, targetId: actor.id, guardianId: guardian.id, moveName: move.name }
          );
          applyTacticalStatus(state, actor, move.status as TacticalStatus);
          break;
        }
        case "inflict_disease": {
          if (!actor.alive) break;
          appendLog(
            state,
            "guardian",
            `${guardian.name} (${move.name}) amaldiçoou ${actor.name}!`,
            { ownerId: owner.id, targetId: actor.id, guardianId: guardian.id, moveName: move.name }
          );
          applyDisease(state, actor, (move.status as DiseaseStage | undefined) ?? "cold");
          break;
        }
        case "draw_card": {
          const drawn = drawCards(state, owner, Math.max(1, val), registry, rng, true);
          const extraHp = move.power ?? 0;
          if (extraHp > 0) {
            owner.hp += extraHp;
            recordHealStat(state, owner.id, extraHp);
          }
          appendLog(
            state,
            "guardian",
            extraHp > 0
              ? `${guardian.name} (${move.name}) deu ${drawn.length} carta(s) e +${extraHp} HP para ${owner.name}!`
              : `${guardian.name} (${move.name}) presenteou ${owner.name} com ${drawn.length} carta(s)!`,
            { ownerId: owner.id, guardianId: guardian.id, moveName: move.name }
          );
          break;
        }
        case "grant_adrenaline": {
          if (val > 0) {
            owner.hp += val;
            recordHealStat(state, owner.id, val);
          }
          if (!owner.buffs.includes("adrenaline")) {
            owner.buffs.push("adrenaline");
          }
          appendLog(
            state,
            "guardian",
            `${guardian.name} (${move.name}) concedeu Adrenalina${val > 0 ? ` e +${val} HP` : ""} a ${owner.name}!`,
            { ownerId: owner.id, guardianId: guardian.id, moveName: move.name }
          );
          break;
        }
        case "drain_hp": {
          if (!actor.alive) break;
          actor.hp -= val;
          owner.hp += val;
          recordDamageStat(state, owner.id, val);
          recordHealStat(state, owner.id, val);
          appendLog(
            state,
            "guardian",
            `${guardian.name} (${move.name}) drenou ${val} HP de ${actor.name} para ${owner.name}!`,
            { ownerId: owner.id, targetId: actor.id, guardianId: guardian.id, moveName: move.name }
          );
          if (!markKoIfDead(state, actor, guardian.name, owner.id)) {
            maybeDismissGuardianOnDamage(state, actor, registry, rng);
          }
          break;
        }
      }
      continue;
    }

    // Legacy fallback if a custom Guardian has no `moves` array
    switch (guardian.effect) {
      case "damage_opponent": {
        if (!actor.alive) break;
        actor.hp -= guardian.value;
        recordDamageStat(state, owner.id, guardian.value);
        appendLog(
          state,
          "guardian",
          `${guardian.name} (${owner.name}) causou ${guardian.value} de dano em ${actor.name}!`,
          { ownerId: owner.id, targetId: actor.id, guardianId: guardian.id }
        );
        if (!markKoIfDead(state, actor, guardian.name, owner.id)) {
          maybeDismissGuardianOnDamage(state, actor, registry, rng);
        }
        break;
      }
      case "heal_owner_hp": {
        owner.hp += guardian.value;
        recordHealStat(state, owner.id, guardian.value);
        appendLog(
          state,
          "guardian",
          `${guardian.name} curou ${guardian.value} HP de ${owner.name}!`,
          { ownerId: owner.id, guardianId: guardian.id }
        );
        break;
      }
      case "heal_owner_mp": {
        owner.mp += guardian.value;
        appendLog(
          state,
          "guardian",
          `${guardian.name} restaurou ${guardian.value} MP de ${owner.name}!`,
          { ownerId: owner.id, guardianId: guardian.id }
        );
        break;
      }
      case "steal_yen": {
        const stolen = actor.alive ? Math.min(actor.yen, Math.floor(guardian.value / 2)) : 0;
        if (stolen > 0) actor.yen -= stolen;
        owner.yen += guardian.value;
        appendLog(
          state,
          "guardian",
          `${guardian.name} concedeu ¥${guardian.value} a ${owner.name}!`,
          { ownerId: owner.id, targetId: actor.id, guardianId: guardian.id, stolen }
        );
        break;
      }
      case "cleanse_or_heal": {
        if (cureAllStatuses(owner)) {
          appendLog(
            state,
            "guardian",
            `${guardian.name} purificou ${owner.name}!`,
            { ownerId: owner.id, guardianId: guardian.id }
          );
        } else {
          owner.hp += guardian.value;
          recordHealStat(state, owner.id, guardian.value);
          appendLog(
            state,
            "guardian",
            `${guardian.name} curou ${guardian.value} HP de ${owner.name}!`,
            { ownerId: owner.id, guardianId: guardian.id }
          );
        }
        break;
      }
      case "inflict_disease": {
        if (!actor.alive) break;
        applyDisease(state, actor, "cold");
        break;
      }
      case "heal_owner_hp_mp": {
        const mpGain = Math.ceil(guardian.value / 2);
        owner.hp += guardian.value;
        owner.mp += mpGain;
        recordHealStat(state, owner.id, guardian.value);
        appendLog(
          state,
          "guardian",
          `${guardian.name} restaurou ${guardian.value} HP e ${mpGain} MP de ${owner.name}!`,
          { ownerId: owner.id, guardianId: guardian.id }
        );
        break;
      }
      case "inflict_dream": {
        if (!actor.alive) break;
        applyTacticalStatus(state, actor, "dream");
        break;
      }
      case "draw_owner_card": {
        drawCards(state, owner, Math.max(1, guardian.value), registry, rng, true);
        break;
      }
      case "damage_all_opponents": {
        const targets = state.players.filter((p) => p.alive && !areAllies(state, owner, p));
        for (const t of targets) {
          t.hp -= guardian.value;
          recordDamageStat(state, owner.id, guardian.value);
          if (!markKoIfDead(state, t, guardian.name, owner.id)) {
            maybeDismissGuardianOnDamage(state, t, registry, rng);
          }
        }
        break;
      }
      default:
        break;
    }
  }

  return null;
}
