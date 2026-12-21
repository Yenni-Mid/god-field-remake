import {
  areAllies,
  GUARDIAN_TRIGGER_CHANCE,
  recordDamageStat,
  recordHealStat,
  type CardRegistry,
  type GameState,
  type PlayerState,
  type Rng
} from "./types";
import { appendLog, drawCards } from "./deck";
import { pickRandom } from "./rng";
import { applyDisease, applyTacticalStatus, cureAllStatuses, markKoIfDead } from "./status";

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

export function triggerOpponentsGuardians(
  state: GameState,
  actingPlayerId: string,
  registry: CardRegistry,
  rng: Rng
): void {
  const actor = state.players.find((p) => p.id === actingPlayerId);
  if (!actor) return;

  for (const owner of state.players) {
    if (!owner.alive || !owner.guardianId || areAllies(state, owner, actor)) {
      continue;
    }
    const guardian = registry.guardiansById[owner.guardianId];
    if (!guardian) continue;

    if (rng() >= GUARDIAN_TRIGGER_CHANCE) {
      continue;
    }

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
        markKoIfDead(state, actor, guardian.name, owner.id);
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
        if (stolen > 0) {
          actor.yen -= stolen;
        }
        owner.yen += guardian.value;
        appendLog(
          state,
          "guardian",
          stolen > 0
            ? `${guardian.name} concedeu ¥${guardian.value} a ${owner.name} (roubou ¥${stolen} de ${actor.name})!`
            : `${guardian.name} concedeu ¥${guardian.value} a ${owner.name}!`,
          { ownerId: owner.id, targetId: actor.id, guardianId: guardian.id, stolen }
        );
        break;
      }
      case "cleanse_or_heal": {
        if (cureAllStatuses(owner)) {
          appendLog(
            state,
            "guardian",
            `${guardian.name} purificou todas as doenças e status de ${owner.name}!`,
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
        appendLog(
          state,
          "guardian",
          `${guardian.name} (${owner.name}) amaldiçoou ${actor.name}!`,
          { ownerId: owner.id, targetId: actor.id, guardianId: guardian.id }
        );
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
        appendLog(
          state,
          "guardian",
          `${guardian.name} (${owner.name}) envolveu ${actor.name} em Sonho!`,
          { ownerId: owner.id, targetId: actor.id, guardianId: guardian.id }
        );
        applyTacticalStatus(state, actor, "dream");
        break;
      }
      case "draw_owner_card": {
        const drawn = drawCards(state, owner, Math.max(1, guardian.value), registry, rng, true);
        if (drawn.length > 0) {
          appendLog(
            state,
            "guardian",
            `${guardian.name} presenteou ${owner.name} com ${drawn.length} carta(s)!`,
            { ownerId: owner.id, guardianId: guardian.id }
          );
        }
        break;
      }
      case "damage_all_opponents": {
        const targets = state.players.filter((p) => p.alive && !areAllies(state, owner, p));
        for (const t of targets) {
          t.hp -= guardian.value;
          recordDamageStat(state, owner.id, guardian.value);
          appendLog(
            state,
            "guardian",
            `${guardian.name} (${owner.name}) atingiu ${t.name} com ${guardian.value} de dano!`,
            { ownerId: owner.id, targetId: t.id, guardianId: guardian.id }
          );
          markKoIfDead(state, t, guardian.name, owner.id);
        }
        break;
      }
      case "heal_and_burn": {
        owner.hp += guardian.value;
        recordHealStat(state, owner.id, guardian.value);
        if (actor.alive) {
          actor.hp -= guardian.value;
          recordDamageStat(state, owner.id, guardian.value);
          appendLog(
            state,
            "guardian",
            `${guardian.name} curou ${guardian.value} HP de ${owner.name} e causou ${guardian.value} de dano de Fogo em ${actor.name}!`,
            { ownerId: owner.id, targetId: actor.id, guardianId: guardian.id }
          );
          markKoIfDead(state, actor, guardian.name, owner.id);
        } else {
          appendLog(
            state,
            "guardian",
            `${guardian.name} curou ${guardian.value} HP de ${owner.name}!`,
            { ownerId: owner.id, guardianId: guardian.id }
          );
        }
        break;
      }
      case "grant_adrenaline": {
        owner.hp += guardian.value;
        recordHealStat(state, owner.id, guardian.value);
        if (!owner.buffs.includes("adrenaline")) {
          owner.buffs.push("adrenaline");
        }
        appendLog(
          state,
          "guardian",
          `${guardian.name} concedeu Adrenalina e +${guardian.value} HP a ${owner.name}!`,
          { ownerId: owner.id, guardianId: guardian.id }
        );
        break;
      }
      case "inflict_fog_and_mp": {
        owner.mp += guardian.value;
        appendLog(
          state,
          "guardian",
          `${guardian.name} restaurou ${guardian.value} MP de ${owner.name} e envolveu ${actor.name} em Névoa!`,
          { ownerId: owner.id, targetId: actor.id, guardianId: guardian.id }
        );
        if (actor.alive) applyTacticalStatus(state, actor, "fog");
        break;
      }
      case "heal_owner_hp_yen": {
        owner.hp += guardian.value;
        owner.yen += 6;
        recordHealStat(state, owner.id, guardian.value);
        appendLog(
          state,
          "guardian",
          `${guardian.name} restaurou ${guardian.value} HP e concedeu ¥6 a ${owner.name}!`,
          { ownerId: owner.id, guardianId: guardian.id }
        );
        break;
      }
      case "drain_opponent_hp": {
        if (!actor.alive) break;
        actor.hp -= guardian.value;
        owner.hp += guardian.value;
        recordDamageStat(state, owner.id, guardian.value);
        recordHealStat(state, owner.id, guardian.value);
        appendLog(
          state,
          "guardian",
          `${guardian.name} drenou ${guardian.value} HP de ${actor.name} para ${owner.name}!`,
          { ownerId: owner.id, targetId: actor.id, guardianId: guardian.id }
        );
        markKoIfDead(state, actor, guardian.name, owner.id);
        break;
      }
      case "inflict_silence_opponent": {
        if (!actor.alive) break;
        appendLog(
          state,
          "guardian",
          `${guardian.name} (${owner.name}) silenciou os milagres de ${actor.name}!`,
          { ownerId: owner.id, targetId: actor.id, guardianId: guardian.id }
        );
        applyTacticalStatus(state, actor, "silence");
        break;
      }
      default:
        break;
    }
  }
}
