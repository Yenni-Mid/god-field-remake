import { describe, expect, it } from "vitest";
import { loadFullRegistry, loadOfficialRegistry } from "../cards/index";
import { chooseBotAction } from "../engine/bot";
import { applyAction, createGame } from "../engine/game";
import { createSeededRng } from "../engine/rng";
import { MAX_HAND_SIZE, type CardRegistry, type PlayerInput } from "../engine/types";

function runSimulationSuite(
  registry: CardRegistry,
  label: string,
  apocalypseTurn: number | null
): { totalSteps: number; avgTurns: number } {
  let totalSteps = 0;
  let totalTurns = 0;
  let totalGames = 0;

  const configs = [
    { count: 2, seedStart: 1, games: 12 },
    { count: 4, seedStart: 100, games: 10 }
  ];

  for (const cfg of configs) {
    for (let g = 0; g < cfg.games; g++) {
      const rng = createSeededRng(cfg.seedStart + g);
      const players = Array.from({ length: cfg.count }, (_, idx) => ({
        id: `bot_${idx + 1}`,
        name: `Bot ${idx + 1}`,
        isBot: true
      }));

      let state = createGame(players, registry, rng, {
        gameId: `sim_${label}_${cfg.count}_${g}`,
        apocalypseTurn: g % 2 === 0 ? apocalypseTurn : 100
      });
      let steps = 0;
      const maxSteps = 500;

      while (state.phase !== "finished" && steps < maxSteps) {
        const actorId =
          state.phase === "awaiting_defense"
            ? state.pendingAction!.currentDefenderId
            : state.phase === "awaiting_trade_buy"
              ? state.pendingTradeBuy!.buyerId
              : state.currentPlayerId;

        const action = chooseBotAction(state, actorId, registry, rng);
        const result = applyAction(state, action, registry, rng);
        expect(result.ok, result.ok ? "" : `[${label}] Action ${action.type} failed: ${result.error}`).toBe(
          true
        );
        if (!result.ok) break;
        state = result.state;
        steps++;
        totalSteps++;

        for (const p of state.players) {
          expect(Number.isNaN(p.hp)).toBe(false);
          expect(p.mp).toBeGreaterThanOrEqual(0);
          expect(p.yen).toBeGreaterThanOrEqual(0);
          expect(p.hand.length).toBeLessThanOrEqual(MAX_HAND_SIZE);
        }
      }

      expect(steps).toBeLessThan(maxSteps);
      expect(state.phase).toBe("finished");
      totalTurns += state.turnNumber;
      totalGames += 1;
    }
  }

  return { totalSteps, avgTurns: totalTurns / Math.max(1, totalGames) };
}

describe("Bot simulation (1,500+ actions, zero softlocks)", () => {
  it("simulates 1v1 and 4-player matches with Official catalog (101 cards)", () => {
    const res = runSimulationSuite(loadOfficialRegistry(), "official", 20);
    expect(res.totalSteps).toBeGreaterThanOrEqual(1000);
  });

  it("simulates 1v1 and 4-player matches with Full catalog (357 cards + Apocalypse Devils)", () => {
    const res = runSimulationSuite(loadFullRegistry(), "full", 20);
    expect(res.totalSteps).toBeGreaterThanOrEqual(1500);
    expect(res.avgTurns).toBeGreaterThanOrEqual(4);
    expect(res.avgTurns).toBeLessThanOrEqual(50);
  });

  it("simulates 2v2 Teams and Boss Raid matches with zero softlocks", () => {
    const registry = loadFullRegistry();

    for (let seed = 1; seed <= 6; seed++) {
      const rng = createSeededRng(1000 + seed);
      const teamPlayers: PlayerInput[] = [
        { id: "b1", name: "Azul 1", isBot: true, team: "blue" },
        { id: "b2", name: "Azul 2", isBot: true, team: "blue" },
        { id: "r1", name: "Verm 1", isBot: true, team: "red" },
        { id: "r2", name: "Verm 2", isBot: true, team: "red" }
      ];
      let state = createGame(teamPlayers, registry, rng, { mode: "teams", gameId: `team_${seed}` });
      let steps = 0;
      while (state.phase !== "finished" && steps < 600) {
        const actorId =
          state.phase === "awaiting_defense"
            ? state.pendingAction!.currentDefenderId
            : state.phase === "awaiting_trade_buy"
              ? state.pendingTradeBuy!.buyerId
              : state.currentPlayerId;
        const action = chooseBotAction(state, actorId, registry, rng);
        const res = applyAction(state, action, registry, rng);
        expect(res.ok, res.ok ? "" : `Teams fail: ${res.error}`).toBe(true);
        if (!res.ok) break;
        state = res.state;
        steps++;
      }
      expect(state.phase).toBe("finished");
      expect(["blue", "red"]).toContain(state.winnerTeam);
    }

    for (let seed = 1; seed <= 6; seed++) {
      const rng = createSeededRng(2000 + seed);
      const raidPlayers: PlayerInput[] = [
        { id: "h1", name: "Herói 1", isBot: true, team: "blue" },
        { id: "h2", name: "Herói 2", isBot: true, team: "blue" },
        { id: "h3", name: "Herói 3", isBot: true, team: "blue" },
        {
          id: "boss_1",
          name: "Deus do Caos",
          isBot: true,
          isBoss: true,
          team: "red",
          startingHpOverride: 160,
          startingMpOverride: 24,
          startingYenOverride: 40
        }
      ];
      let state = createGame(raidPlayers, registry, rng, { mode: "boss", gameId: `boss_${seed}` });
      let steps = 0;
      while (state.phase !== "finished" && steps < 700) {
        const actorId =
          state.phase === "awaiting_defense"
            ? state.pendingAction!.currentDefenderId
            : state.phase === "awaiting_trade_buy"
              ? state.pendingTradeBuy!.buyerId
              : state.currentPlayerId;
        const action = chooseBotAction(state, actorId, registry, rng);
        const res = applyAction(state, action, registry, rng);
        expect(res.ok, res.ok ? "" : `Boss fail: ${res.error}`).toBe(true);
        if (!res.ok) break;
        state = res.state;
        steps++;
      }
      expect(state.phase).toBe("finished");
      expect(["blue", "red"]).toContain(state.winnerTeam);
    }
  });
});
