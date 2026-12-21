import {
  DEVIL_TRIGGER_CHANCE,
  type CardRegistry,
  type DevilDefinition,
  type GameState,
  type PlayerState,
  type Rng
} from "./types";
import { appendLog } from "./deck";
import { maybeDismissGuardianOnDamage } from "./guardians";
import { applyDisease, applyTacticalStatus, markKoIfDead } from "./status";

function pickWeightedDevil(devils: DevilDefinition[], rng: Rng): DevilDefinition | null {
  if (devils.length === 0) return null;
  const totalWeight = devils.reduce((sum, d) => sum + (d.weight ?? 1), 0);
  if (totalWeight <= 0) return devils[0];
  let roll = rng() * totalWeight;
  for (const d of devils) {
    roll -= d.weight ?? 1;
    if (roll < 0) return d;
  }
  return devils[devils.length - 1];
}

export function maybeTriggerDevil(
  state: GameState,
  player: PlayerState,
  registry: CardRegistry,
  rng: Rng
): void {
  if (
    state.apocalypseTurn === null ||
    state.turnNumber < state.apocalypseTurn ||
    !player.alive ||
    registry.devils.length === 0
  ) {
    return;
  }

  if (rng() >= DEVIL_TRIGGER_CHANCE) {
    return;
  }

  const devil = pickWeightedDevil(registry.devils, rng);
  if (!devil) return;

  switch (devil.effect) {
    case "grace_fairy": {
      const stats = ["hp", "mp", "yen"] as const;
      const stat = stats[Math.floor(rng() * stats.length)];
      if (stat === "hp") {
        player.hp += devil.value;
        appendLog(
          state,
          "devil",
          `FADA DA GRAÇA: ${devil.name} abençoou ${player.name} com +${devil.value} HP!`,
          { playerId: player.id, devilId: devil.id, amount: devil.value, stat, isBlessing: true }
        );
      } else if (stat === "mp") {
        player.mp += devil.value;
        appendLog(
          state,
          "devil",
          `FADA DA GRAÇA: ${devil.name} abençoou ${player.name} com +${devil.value} MP!`,
          { playerId: player.id, devilId: devil.id, amount: devil.value, stat, isBlessing: true }
        );
      } else {
        player.yen += devil.value;
        appendLog(
          state,
          "devil",
          `FADA DA GRAÇA: ${devil.name} abençoou ${player.name} com +¥${devil.value}!`,
          { playerId: player.id, devilId: devil.id, amount: devil.value, stat, isBlessing: true }
        );
      }
      break;
    }
    case "drain_hp": {
      player.hp -= devil.value;
      appendLog(
        state,
        "devil",
        `DEMÔNIO: ${devil.name} atacou ${player.name} e causou ${devil.value} de dano indefensável!`,
        { playerId: player.id, devilId: devil.id, amount: devil.value }
      );
      if (!markKoIfDead(state, player, devil.name)) {
        maybeDismissGuardianOnDamage(state, player, registry, rng);
      }
      break;
    }
    case "drain_yen": {
      const lost = Math.min(player.yen, devil.value);
      player.yen -= lost;
      appendLog(
        state,
        "devil",
        `DEMÔNIO: ${devil.name} roubou ¥${lost} de ${player.name}!`,
        { playerId: player.id, devilId: devil.id, amount: lost }
      );
      break;
    }
    case "inflict_disease": {
      appendLog(
        state,
        "devil",
        `DEMÔNIO: ${devil.name} amaldiçoou ${player.name}!`,
        { playerId: player.id, devilId: devil.id }
      );
      applyDisease(state, player, "cold");
      break;
    }
    case "drain_mp": {
      const lost = Math.min(player.mp, devil.value);
      player.mp -= lost;
      appendLog(
        state,
        "devil",
        `DEMÔNIO: ${devil.name} drenou ${lost} MP de ${player.name}!`,
        { playerId: player.id, devilId: devil.id, amount: lost }
      );
      break;
    }
    case "discard_random": {
      const count = Math.min(devil.value, player.hand.length);
      for (let i = 0; i < count; i++) {
        const idx = Math.floor(rng() * player.hand.length);
        player.hand.splice(idx, 1);
      }
      appendLog(
        state,
        "devil",
        `DEMÔNIO: ${devil.name} descartou ${count} carta(s) da mão de ${player.name}!`,
        { playerId: player.id, devilId: devil.id, amount: count }
      );
      break;
    }
    case "inflict_silence_mp": {
      const lost = Math.min(player.mp, devil.value);
      player.mp -= lost;
      appendLog(
        state,
        "devil",
        `DEMÔNIO: ${devil.name} silenciou ${player.name} e drenou ${lost} MP!`,
        { playerId: player.id, devilId: devil.id, amount: lost }
      );
      applyTacticalStatus(state, player, "silence");
      break;
    }
    case "inflict_flash_damage": {
      player.hp -= devil.value;
      appendLog(
        state,
        "devil",
        `DEMÔNIO: ${devil.name} cegou ${player.name} e causou ${devil.value} de dano!`,
        { playerId: player.id, devilId: devil.id, amount: devil.value }
      );
      applyTacticalStatus(state, player, "flash");
      if (!markKoIfDead(state, player, devil.name)) {
        maybeDismissGuardianOnDamage(state, player, registry, rng);
      }
      break;
    }
    case "inflict_dream_discard": {
      const count = Math.min(devil.value, player.hand.length);
      for (let i = 0; i < count; i++) {
        const idx = Math.floor(rng() * player.hand.length);
        player.hand.splice(idx, 1);
      }
      appendLog(
        state,
        "devil",
        `DEMÔNIO: ${devil.name} lançou Sonho em ${player.name} e descartou ${count} carta(s)!`,
        { playerId: player.id, devilId: devil.id, amount: count }
      );
      applyTacticalStatus(state, player, "dream");
      break;
    }
    case "drain_hp_mp": {
      player.hp -= devil.value;
      const lostMp = Math.min(player.mp, devil.value);
      player.mp -= lostMp;
      appendLog(
        state,
        "devil",
        `DEMÔNIO: ${devil.name} devorou ${devil.value} HP e ${lostMp} MP de ${player.name}!`,
        { playerId: player.id, devilId: devil.id, amount: devil.value }
      );
      if (!markKoIfDead(state, player, devil.name)) {
        maybeDismissGuardianOnDamage(state, player, registry, rng);
      }
      break;
    }
    case "inflict_fog_yen": {
      const lostYen = Math.min(player.yen, devil.value);
      player.yen -= lostYen;
      appendLog(
        state,
        "devil",
        `DEMÔNIO: ${devil.name} envolveu ${player.name} em Névoa e roubou ¥${lostYen}!`,
        { playerId: player.id, devilId: devil.id, amount: lostYen }
      );
      applyTacticalStatus(state, player, "fog");
      break;
    }
    default:
      break;
  }
}
