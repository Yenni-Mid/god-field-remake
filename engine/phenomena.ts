import {
  MAX_HAND_SIZE,
  type CardInstance,
  type CardRegistry,
  type GameState,
  type Rng
} from "./types";
import { appendLog, drawCard } from "./deck";
import { maybeDismissGuardianOnDamage } from "./guardians";
import { pickRandom } from "./rng";
import { applyDisease, applyTacticalStatus, cureAllStatuses } from "./status";

export function triggerPhenomenon(
  state: GameState,
  registry: CardRegistry,
  rng: Rng,
  phenomenonId?: string
): void {
  if (registry.phenomena.length === 0) return;
  const phenomenon = phenomenonId
    ? registry.phenomenaById[phenomenonId]
    : pickRandom(registry.phenomena, rng);
  if (!phenomenon) return;

  const alive = state.players.filter((p) => p.alive);
  appendLog(
    state,
    "phenomenon",
    `FENÔMENO GLOBAL: ${phenomenon.name}! ${phenomenon.description}`,
    { phenomenonId: phenomenon.id }
  );

  switch (phenomenon.effect) {
    case "tornado": {
      for (const p of alive) {
        const before = p.hp;
        p.hp = p.isBoss ? Math.max(20, Math.floor(p.hp * 0.5)) : 1;
        if (p.hp < before) maybeDismissGuardianOnDamage(state, p, registry, rng);
      }
      break;
    }
    case "gold_mountain": {
      for (const p of alive) {
        p.yen += 20;
      }
      break;
    }
    case "dense_fog": {
      for (const p of alive) {
        applyTacticalStatus(state, p, "fog");
      }
      break;
    }
    case "black_hole": {
      for (const p of alive) {
        p.guardianId = null;
        const discardCount = Math.min(2, p.hand.length);
        for (let i = 0; i < discardCount; i++) {
          const idx = Math.floor(rng() * p.hand.length);
          p.hand.splice(idx, 1);
        }
      }
      break;
    }
    case "blessing_rain": {
      for (const p of alive) {
        p.hp += 10;
        p.mp += 5;
        cureAllStatuses(p);
      }
      break;
    }
    case "magnetic_storm": {
      if (alive.length < 2) break;
      const removed: (CardInstance | null)[] = alive.map((p) => {
        if (p.hand.length === 0) return null;
        const idx = Math.floor(rng() * p.hand.length);
        return p.hand.splice(idx, 1)[0];
      });
      for (let i = 0; i < alive.length; i++) {
        const card = removed[i];
        if (!card) continue;
        const nextPlayer = alive[(i + 1) % alive.length];
        if (nextPlayer.hand.length < MAX_HAND_SIZE) {
          nextPlayer.hand.push(card);
        } else {
          // Return card to original owner if recipient hand is full
          alive[i].hand.push(card);
        }
      }
      break;
    }
    case "solar_eclipse": {
      for (const p of alive) {
        applyTacticalStatus(state, p, "silence");
        applyTacticalStatus(state, p, "flash");
      }
      break;
    }
    case "meteor_shower": {
      for (const p of alive) {
        const before = p.hp;
        p.hp = Math.max(1, p.hp - 6);
        if (p.hp < before) maybeDismissGuardianOnDamage(state, p, registry, rng);
      }
      break;
    }
    case "eternal_spring": {
      for (const p of alive) {
        p.hp += 8;
        p.mp += 8;
        p.yen += 10;
        cureAllStatuses(p);
      }
      break;
    }
    case "mass_nightmare": {
      for (const p of alive) {
        applyTacticalStatus(state, p, "dream");
        if (p.hand.length > 0) {
          const idx = Math.floor(rng() * p.hand.length);
          p.hand.splice(idx, 1);
          drawCard(state, p, registry, rng, true);
        }
      }
      break;
    }
    case "aurora_borealis": {
      for (const p of alive) {
        p.mp += 8;
        cureAllStatuses(p);
      }
      break;
    }
    case "volcanic_eruption": {
      for (const p of alive) {
        const before = p.hp;
        p.hp = Math.max(1, p.hp - 5);
        if (p.hp < before) maybeDismissGuardianOnDamage(state, p, registry, rng);
        applyDisease(state, p, "fever");
      }
      break;
    }
    case "free_market": {
      for (const p of alive) {
        p.yen += 12;
        drawCard(state, p, registry, rng, true);
      }
      break;
    }
    case "blood_moon": {
      for (const p of alive) {
        const before = p.hp;
        p.hp = Math.max(1, p.hp - 4);
        if (p.hp < before) maybeDismissGuardianOnDamage(state, p, registry, rng);
        applyTacticalStatus(state, p, "flash");
      }
      break;
    }
    case "arcane_storm": {
      for (const p of alive) {
        p.mp = Math.max(0, p.mp - 4);
        drawCard(state, p, registry, rng, true);
      }
      break;
    }
    case "cosmic_balance": {
      const heroes = alive.filter((p) => !p.isBoss);
      if (heroes.length >= 2) {
        const avg = Math.max(
          10,
          Math.round(heroes.reduce((sum, p) => sum + p.hp, 0) / heroes.length)
        );
        for (const p of heroes) {
          p.hp = avg;
        }
      }
      break;
    }
    default:
      break;
  }
}
