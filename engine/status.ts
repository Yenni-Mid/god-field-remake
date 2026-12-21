import {
  DISEASE_WORSEN_CHANCE,
  TACTICAL_STATUS_CLEAR_CHANCE,
  type CardRegistry,
  type DiseaseStage,
  type GameState,
  type PlayerState,
  type Rng,
  type TacticalStatus
} from "./types";
import { appendLog } from "./deck";
import { maybeDismissGuardianOnDamage } from "./guardians";

export const DISEASE_ORDER: DiseaseStage[] = ["cold", "fever", "hell", "heaven"];

export const DISEASE_LABELS: Record<DiseaseStage, string> = {
  cold: "Frio",
  fever: "Febre",
  hell: "Inferno",
  heaven: "Céu"
};

export const STATUS_LABELS: Record<TacticalStatus, string> = {
  flash: "Clarão",
  fog: "Névoa",
  dream: "Sonho",
  silence: "Silêncio"
};

export const DISEASE_HP_DELTA: Record<DiseaseStage, number> = {
  cold: -1,
  fever: -2,
  hell: -5,
  heaven: 5
};

export function markKoIfDead(
  state: GameState,
  player: PlayerState,
  reason: string,
  killerId?: string
): boolean {
  if (player.alive && player.hp <= 0) {
    player.hp = 0;
    player.alive = false;
    player.guardianId = null;
    if (killerId && killerId !== player.id && state.stats[killerId]) {
      state.stats[killerId].kills += 1;
    }
    appendLog(state, "ko", `${player.name} foi eliminado (${reason})!`, {
      playerId: player.id,
      reason,
      killerId
    });
    return true;
  }
  return false;
}

export function applyDisease(
  state: GameState,
  player: PlayerState,
  incomingStage: DiseaseStage = "cold"
): void {
  if (!player.alive) return;

  if (player.disease === null) {
    player.disease = incomingStage;
    appendLog(
      state,
      "disease",
      `${player.name} contraiu ${DISEASE_LABELS[incomingStage]}!`,
      { playerId: player.id, disease: incomingStage }
    );
    return;
  }

  const currentIdx = DISEASE_ORDER.indexOf(player.disease);
  if (currentIdx === DISEASE_ORDER.length - 1) {
    if (player.isBoss) {
      player.hp -= 25;
      player.disease = null;
      appendLog(
        state,
        "disease",
        `CONVULSÃO vs CHEFE! ${player.name} resistiu à morte súbita e sofreu 25 de dano!`,
        { playerId: player.id, disease: "heaven" }
      );
      markKoIfDead(state, player, "CONVULSÃO / SEIZURE");
      return;
    }
    player.hp = 0;
    player.disease = null;
    markKoIfDead(state, player, "CONVULSÃO / SEIZURE");
    return;
  }

  const nextStage = DISEASE_ORDER[currentIdx + 1];
  player.disease = nextStage;
  appendLog(
    state,
    "disease",
    `A doença de ${player.name} piorou para ${DISEASE_LABELS[nextStage]}!`,
    { playerId: player.id, disease: nextStage }
  );
}

export function applyTacticalStatus(
  state: GameState,
  player: PlayerState,
  status: TacticalStatus
): void {
  if (!player.alive) return;
  if (!player.statuses.includes(status)) {
    player.statuses.push(status);
    appendLog(
      state,
      "status",
      `${player.name} sofreu o status ${STATUS_LABELS[status]}!`,
      { playerId: player.id, status }
    );
  } else {
    appendLog(
      state,
      "status",
      `${player.name} já está sob o efeito de ${STATUS_LABELS[status]}.`,
      { playerId: player.id, status }
    );
  }
}

export function cureAllStatuses(player: PlayerState): boolean {
  const hadAnything = player.disease !== null || player.statuses.length > 0;
  player.disease = null;
  player.statuses = [];
  return hadAnything;
}

export function tickStartOfTurnStatuses(
  state: GameState,
  player: PlayerState,
  rng: Rng,
  registry?: CardRegistry
): void {
  if (!player.alive) return;
  if (player.disease !== null) {
    const stage = player.disease;
    const delta = DISEASE_HP_DELTA[stage];
    player.hp += delta;
    if (delta < 0) {
      appendLog(
        state,
        "disease_tick",
        `${DISEASE_LABELS[stage]} causou ${Math.abs(delta)} de dano em ${player.name}.`,
        { playerId: player.id, disease: stage, delta }
      );
      if (markKoIfDead(state, player, DISEASE_LABELS[stage])) {
        return;
      }
      if (registry) {
        maybeDismissGuardianOnDamage(state, player, registry, rng);
      }
    } else {
      appendLog(
        state,
        "disease_tick",
        `${DISEASE_LABELS[stage]} curou ${delta} HP de ${player.name}.`,
        { playerId: player.id, disease: stage, delta }
      );
    }

    if (rng() < DISEASE_WORSEN_CHANCE) {
      applyDisease(state, player, stage);
    }
  }
}

export function tickEndOfTurnStatuses(
  state: GameState,
  player: PlayerState,
  rng: Rng
): void {
  if (!player.alive || player.statuses.length === 0) return;
  const remaining: TacticalStatus[] = [];
  for (const status of player.statuses) {
    if (rng() < TACTICAL_STATUS_CLEAR_CHANCE) {
      appendLog(
        state,
        "status_clear",
        `${player.name} se recuperou de ${STATUS_LABELS[status]}.`,
        { playerId: player.id, status }
      );
    } else {
      remaining.push(status);
    }
  }
  player.statuses = remaining;
}
