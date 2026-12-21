import { describe, expect, it } from "vitest";
import { loadFullRegistry, loadOfficialRegistry } from "../cards/index";
import {
  canArmorBlockElement,
  combineAttackElements,
  validateDefenseSelection
} from "../engine/combat";
import { applyAction, createGame, getPlayerView } from "../engine/game";
import { createSeededRng } from "../engine/rng";
import { applyDisease } from "../engine/status";
import { maybeDismissGuardianOnDamage, triggerOpponentsGuardians } from "../engine/guardians";
import { triggerPhenomenon } from "../engine/phenomena";
import { maybeTriggerDevil } from "../engine/devils";
import type { GameState } from "../engine/types";

const registry = loadOfficialRegistry();
const fullRegistry = loadFullRegistry();

function setHand(state: GameState, playerId: string, cardIds: string[]): string[] {
  const player = state.players.find((p) => p.id === playerId)!;
  player.hand = cardIds.map((cardId) => ({ uid: `u_${state.nextUid++}`, cardId }));
  return player.hand.map((c) => c.uid);
}

describe("Element rules", () => {
  it("combines attack elements faithfully", () => {
    expect(combineAttackElements(["none", "fire"])).toBe("fire");
    expect(combineAttackElements(["fire", "water"])).toBe("none");
    expect(combineAttackElements(["light", "fire"])).toBe("fire");
    expect(combineAttackElements(["wood", "light"])).toBe("wood");
    expect(combineAttackElements(["dark", "none"])).toBe("dark");
    expect(combineAttackElements(["fire", "fire"])).toBe("fire");
  });

  it("enforces elemental armor counters", () => {
    const waterMantle = registry.cardsById["off_manto_agua"];
    const fireMantle = registry.cardsById["off_manto_fogo"];
    const woodShield = registry.cardsById["off_escudo_madeira"];
    const stoneShield = registry.cardsById["off_escudo_pedra"];
    const steelArmor = registry.cardsById["off_armadura_aco"];
    const rainbow = registry.cardsById["off_cortina_arco_iris"];
    const superMirror = registry.cardsById["off_super_espelho"];

    expect(canArmorBlockElement(waterMantle, "fire")).toBe(true);
    expect(canArmorBlockElement(fireMantle, "fire")).toBe(false);
    expect(canArmorBlockElement(steelArmor, "fire")).toBe(false);
    expect(canArmorBlockElement(stoneShield, "wood")).toBe(true);
    expect(canArmorBlockElement(woodShield, "earth")).toBe(true);
    expect(canArmorBlockElement(rainbow, "fire")).toBe(true);
    expect(canArmorBlockElement(rainbow, "earth")).toBe(true);
    expect(canArmorBlockElement(rainbow, "light")).toBe(false);
    expect(canArmorBlockElement(steelArmor, "light")).toBe(false);
    expect(canArmorBlockElement(superMirror, "light")).toBe(true);
    expect(canArmorBlockElement(steelArmor, "dark")).toBe(true);
  });
});

describe("Combat, reflection, and rings", () => {
  it("supports + weapon combos and dark instant-KO only when damage >= 1", () => {
    const rng = createSeededRng(42);
    const state = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );

    const p1Uids = setHand(state, "p1", ["off_espada_ferro", "off_plus_pena"]);
    const p2Uids = setHand(state, "p2", ["off_armadura_ferro"]);

    const atk = applyAction(
      state,
      { type: "play_attack", playerId: "p1", cardUids: p1Uids, targetId: "p2" },
      registry,
      rng
    );
    expect(atk.ok).toBe(true);
    if (!atk.ok) return;
    expect(atk.state.pendingAction?.power).toBe(10);

    const def = applyAction(
      atk.state,
      { type: "defend", playerId: "p2", cardUids: p2Uids },
      registry,
      rng
    );
    expect(def.ok).toBe(true);
    if (!def.ok) return;
    expect(def.state.players[1].hp).toBe(36); // 40 - (10 - 6)

    // Dark blocked fully => Bob survives
    const darkState = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );
    const d1 = setHand(darkState, "p1", ["off_foice_trevas"]);
    const d2 = setHand(darkState, "p2", ["off_armadura_ferro"]);
    const da = applyAction(darkState, { type: "play_attack", playerId: "p1", cardUids: d1, targetId: "p2" }, registry, rng);
    expect(da.ok).toBe(true);
    if (!da.ok) return;
    const dd = applyAction(da.state, { type: "defend", playerId: "p2", cardUids: d2 }, registry, rng);
    expect(dd.ok).toBe(true);
    if (!dd.ok) return;
    expect(dd.state.players[1].alive).toBe(true);
    expect(dd.state.players[1].hp).toBe(40);

    // Dark dealing 2 damage => instant KO
    const darkKill = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );
    const dk1 = setHand(darkKill, "p1", ["off_foice_trevas"]);
    const dk2 = setHand(darkKill, "p2", ["off_escudo_couro"]);
    const dka = applyAction(darkKill, { type: "play_attack", playerId: "p1", cardUids: dk1, targetId: "p2" }, registry, rng);
    expect(dka.ok).toBe(true);
    if (!dka.ok) return;
    const dkd = applyAction(dka.state, { type: "defend", playerId: "p2", cardUids: dk2 }, registry, rng);
    expect(dkd.ok).toBe(true);
    if (!dkd.ok) return;
    expect(dkd.state.players[1].alive).toBe(false);
    expect(dkd.state.players[1].hp).toBe(0);
    expect(dkd.state.winnerId).toBe("p1");
  });

  it("enforces flash status limit of 1 defense card", () => {
    const rng = createSeededRng(1);
    const state = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );
    const p1Uids = setHand(state, "p1", ["off_espada_aco"]);
    const p2Uids = setHand(state, "p2", ["off_escudo_couro", "off_armadura_ferro"]);
    state.players[1].statuses.push("flash");

    const atk = applyAction(state, { type: "play_attack", playerId: "p1", cardUids: p1Uids, targetId: "p2" }, registry, rng);
    expect(atk.ok).toBe(true);
    if (!atk.ok) return;

    const validation = validateDefenseSelection(
      atk.state.players[1],
      p2Uids,
      atk.state.pendingAction!,
      registry
    );
    expect(validation.ok).toBe(false);
  });

  it("bounces attacks with Super Mirror and stops infinite mirror loops at bounce cap", () => {
    const rng = createSeededRng(7);
    const state = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );
    const p1Atk = setHand(state, "p1", ["off_espada_luz"]);
    const p2Mir = setHand(state, "p2", ["off_super_espelho"]);

    const a1 = applyAction(state, { type: "play_attack", playerId: "p1", cardUids: p1Atk, targetId: "p2" }, registry, rng);
    expect(a1.ok).toBe(true);
    if (!a1.ok) return;

    const b1 = applyAction(a1.state, { type: "defend", playerId: "p2", cardUids: p2Mir }, registry, rng);
    expect(b1.ok).toBe(true);
    if (!b1.ok) return;
    expect(b1.state.phase).toBe("awaiting_defense");
    expect(b1.state.pendingAction?.currentDefenderId).toBe("p1");
    expect(b1.state.pendingAction?.bounceCount).toBe(1);

    // Simulate bounce cap
    b1.state.pendingAction!.bounceCount = 10;
    const p1Mir = setHand(b1.state, "p1", ["off_super_espelho"]);
    const capped = applyAction(b1.state, { type: "defend", playerId: "p1", cardUids: p1Mir }, registry, rng);
    expect(capped.ok).toBe(true);
    if (!capped.ok) return;
    expect(capped.state.phase).toBe("turn_action");
    expect(capped.state.players[0].hp).toBe(40);
  });

  it("triggers Ring retaliation on damage >= 1 and not when fully blocked", () => {
    const rng = createSeededRng(10);
    const state = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );
    const p1 = setHand(state, "p1", ["off_espada_ferro"]);
    const p2 = setHand(state, "p2", ["off_anel_marte"]);
    const atk = applyAction(state, { type: "play_attack", playerId: "p1", cardUids: p1, targetId: "p2" }, registry, rng);
    expect(atk.ok).toBe(true);
    if (!atk.ok) return;
    const def = applyAction(atk.state, { type: "defend", playerId: "p2", cardUids: p2 }, registry, rng);
    expect(def.ok).toBe(true);
    if (!def.ok) return;
    expect(def.state.players[1].hp).toBe(36);
    expect(def.state.players[0].hp).toBe(36); // Mars ring countered 4 damage

    // Plus weapon alone is rejected
    const plusOnlyState = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );
    const plusOnlyUid = setHand(plusOnlyState, "p1", ["off_plus_pedra"]);
    const badPlus = applyAction(
      plusOnlyState,
      { type: "play_attack", playerId: "p1", cardUids: plusOnlyUid, targetId: "p2" },
      registry,
      rng
    );
    expect(badPlus.ok).toBe(false);

    // Blocked completely (clava 4 vs marte 2 + couro 3) => no retaliation & draws 2 armors back!
    const state2 = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );
    const a2 = setHand(state2, "p1", ["off_clava_bronze"]);
    const d2 = setHand(state2, "p2", ["off_anel_marte", "off_escudo_couro"]);
    const atk2 = applyAction(state2, { type: "play_attack", playerId: "p1", cardUids: a2, targetId: "p2" }, registry, rng);
    if (!atk2.ok) throw new Error(atk2.error);
    const def2 = applyAction(atk2.state, { type: "defend", playerId: "p2", cardUids: d2 }, registry, rng);
    if (!def2.ok) throw new Error(def2.error);
    expect(def2.state.players[1].hp).toBe(40);
    expect(def2.state.players[0].hp).toBe(40);
    expect(def2.state.players[1].hand.length).toBe(2);
  });
});

describe("Diseases, trades, guardians, phenomena, and sanitization", () => {
  it("progresses disease cold -> fever -> hell -> heaven -> SEIZURE KO", () => {
    const state = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      createSeededRng(1)
    );
    const bob = state.players[1];
    applyDisease(state, bob, "cold");
    expect(bob.disease).toBe("cold");
    applyDisease(state, bob, "cold");
    expect(bob.disease).toBe("fever");
    applyDisease(state, bob, "cold");
    expect(bob.disease).toBe("hell");
    applyDisease(state, bob, "cold");
    expect(bob.disease).toBe("heaven");
    applyDisease(state, bob, "cold");
    expect(bob.alive).toBe(false);
    expect(bob.hp).toBe(0);
  });

  it("resolves Sell overflow (¥ -> MP -> HP KO) and reflects Sell with Super Mirror", () => {
    const rng = createSeededRng(3);
    const state = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );
    state.players[1].yen = 5;
    state.players[1].mp = 3;
    state.players[1].hp = 10;
    const [sellUid, offeredUid] = setHand(state, "p1", ["off_trade_sell", "off_super_espelho"]); // price 24
    setHand(state, "p2", []);

    const sell = applyAction(
      state,
      { type: "play_trade_sell", playerId: "p1", cardUid: sellUid, offeredCardUid: offeredUid, targetId: "p2" },
      registry,
      rng
    );
    expect(sell.ok).toBe(true);
    if (!sell.ok) return;

    const accepted = applyAction(
      sell.state,
      { type: "defend", playerId: "p2", cardUids: [] },
      registry,
      rng
    );
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) return;
    // 24 price: pays 5 yen, 3 mp, 16 hp => KO
    expect(accepted.state.players[1].yen).toBe(0);
    expect(accepted.state.players[1].mp).toBe(0);
    expect(accepted.state.players[1].alive).toBe(false);
    expect(accepted.state.players[0].yen).toBe(25);

    // Super Mirror reflection of Sell
    const stateMirror = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );
    const [sUid, oUid] = setHand(stateMirror, "p1", ["off_trade_sell", "off_clava_bronze"]);
    const [mUid] = setHand(stateMirror, "p2", ["off_super_espelho"]);
    const s2 = applyAction(
      stateMirror,
      { type: "play_trade_sell", playerId: "p1", cardUid: sUid, offeredCardUid: oUid, targetId: "p2" },
      registry,
      rng
    );
    if (!s2.ok) throw new Error(s2.error);
    const reflected = applyAction(s2.state, { type: "defend", playerId: "p2", cardUids: [mUid] }, registry, rng);
    if (!reflected.ok) throw new Error(reflected.error);
    expect(reflected.state.pendingAction?.currentDefenderId).toBe("p1");
    expect(reflected.state.pendingAction?.sourceId).toBe("p2");
  });

  it("handles Buy, Exchange, Guardians (25%), Phenomena, and hides opponent hands", () => {
    const rng = createSeededRng(9);
    const state = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );

    const view = getPlayerView(state, "p1");
    expect(view.players[0].hand).toBeDefined();
    expect(view.players[1].hand).toBeUndefined();
    expect(view.players[1].handCount).toBe(9);

    // Exchange conserves total and enforces HP >= 1
    const [exUid] = setHand(state, "p1", ["off_trade_exchange"]);
    const badEx = applyAction(
      state,
      { type: "play_trade_exchange", playerId: "p1", cardUid: exUid, hp: 0, mp: 10, yen: 60 },
      registry,
      rng
    );
    expect(badEx.ok).toBe(false);

    const okEx = applyAction(
      state,
      { type: "play_trade_exchange", playerId: "p1", cardUid: exUid, hp: 50, mp: 10, yen: 10 },
      registry,
      rng
    );
    expect(okEx.ok).toBe(true);
    if (okEx.ok) {
      expect(okEx.state.players[0].hp).toBe(50);
      expect(okEx.state.players[0].mp).toBe(10);
      expect(okEx.state.players[0].yen).toBe(10);
    }

    // Buy flow
    const buyState = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );
    const [buyUid] = setHand(buyState, "p1", ["off_trade_buy"]);
    setHand(buyState, "p2", ["off_espada_ferro"]); // price 8
    const bStart = applyAction(
      buyState,
      { type: "play_trade_buy", playerId: "p1", cardUid: buyUid, targetId: "p2" },
      registry,
      rng
    );
    expect(bStart.ok).toBe(true);
    if (!bStart.ok) return;
    expect(bStart.state.phase).toBe("awaiting_defense");
    expect(bStart.state.pendingAction?.kind).toBe("buy");
    const bAllow = applyAction(
      bStart.state,
      { type: "defend", playerId: "p2", cardUids: [] },
      registry,
      rng
    );
    expect(bAllow.ok).toBe(true);
    if (!bAllow.ok) return;
    const bView = getPlayerView(bAllow.state, "p1");
    expect(bView.pendingTradeBuy?.revealedCardId).toBe("off_espada_ferro");
    const bEnd = applyAction(
      bAllow.state,
      { type: "resolve_trade_buy", playerId: "p1", accept: true },
      registry,
      rng
    );
    expect(bEnd.ok).toBe(true);
    if (!bEnd.ok) return;
    expect(bEnd.state.players[0].yen).toBe(12);
    expect(bEnd.state.players[1].yen).toBe(28);

    // Authentic God Field Guardian trigger at rng = 0.1 (< 0.25) -> defendable attack!
    const gState = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );
    gState.players[1].guardianId = "guard_fogo";
    const gPending = triggerOpponentsGuardians(gState, "p1", registry, () => 0.1);
    expect(gPending).not.toBeNull();
    expect(gPending?.guardianId).toBe("guard_fogo");
    expect(gPending?.element).toBe("fire");
    expect(gPending?.currentDefenderId).toBe("p1");

    // 10% Guardian dismissal on taking HP damage
    expect(maybeDismissGuardianOnDamage(gState, gState.players[1], registry, () => 0.5)).toBe(false);
    expect(gState.players[1].guardianId).toBe("guard_fogo");
    expect(maybeDismissGuardianOnDamage(gState, gState.players[1], registry, () => 0.05)).toBe(true);
    expect(gState.players[1].guardianId).toBeNull();
    gState.players[1].guardianId = "guard_fogo";

    // Phenomena
    triggerPhenomenon(gState, registry, rng, "phen_tornado");
    expect(gState.players[0].hp).toBe(1);
    expect(gState.players[1].hp).toBe(1);

    triggerPhenomenon(gState, registry, rng, "phen_montanha_ouro");
    expect(gState.players[0].yen).toBe(40);
    expect(gState.players[1].yen).toBe(40);

    triggerPhenomenon(gState, registry, rng, "phen_buraco_negro");
    expect(gState.players[1].guardianId).toBeNull();
  });
});

describe("Custom cards pack and Apocalypse Devils", () => {
  it("handles Espada do Eco MP refund, Lança de Vácuo ignoring elemental armor, and Martelo da Dívida", () => {
    const rng = createSeededRng(101);
    const state = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      rng
    );

    // Espada do Eco (fire 7, 2 MP) fully blocked by Escudo do Oceano (water 10) -> refunds 1 MP
    const [ecoUid] = setHand(state, "p1", ["custom_espada_eco"]);
    const [oceanUid] = setHand(state, "p2", ["off_escudo_oceano"]);
    const a1 = applyAction(
      state,
      { type: "play_attack", playerId: "p1", cardUids: [ecoUid], targetId: "p2" },
      fullRegistry,
      rng
    );
    expect(a1.ok).toBe(true);
    if (!a1.ok) return;
    expect(a1.state.players[0].mp).toBe(8);
    const d1 = applyAction(
      a1.state,
      { type: "defend", playerId: "p2", cardUids: [oceanUid] },
      fullRegistry,
      rng
    );
    expect(d1.ok).toBe(true);
    if (!d1.ok) return;
    expect(d1.state.players[0].mp).toBe(9);

    // Lança de Vácuo (none 9) ignores elemental armor (Escudo de Pedra 7 earth -> 0 DEF)
    const vacState = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      () => 0.99
    );
    const [vacUid] = setHand(vacState, "p1", ["custom_lanca_vacuo"]);
    const [stoneUid] = setHand(vacState, "p2", ["off_escudo_pedra"]);
    const va = applyAction(
      vacState,
      { type: "play_attack", playerId: "p1", cardUids: [vacUid], targetId: "p2" },
      fullRegistry,
      () => 0.99
    );
    expect(va.ok).toBe(true);
    if (!va.ok) return;
    const vd = applyAction(
      va.state,
      { type: "defend", playerId: "p2", cardUids: [stoneUid] },
      fullRegistry,
      () => 0.99
    );
    expect(vd.ok).toBe(true);
    if (!vd.ok) return;
    expect(vd.state.players[1].hp).toBe(31); // full 9 dmg despite 7 earth DEF

    // Martelo da Dívida (earth 10, 3 MP): yen overflow into HP
    const debtState = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      rng
    );
    debtState.players[1].yen = 4;
    const [hammerUid] = setHand(debtState, "p1", ["custom_martelo_divida"]);
    setHand(debtState, "p2", []);
    const ha = applyAction(
      debtState,
      { type: "play_attack", playerId: "p1", cardUids: [hammerUid], targetId: "p2" },
      fullRegistry,
      rng
    );
    expect(ha.ok).toBe(true);
    if (!ha.ok) return;
    const hd = applyAction(
      ha.state,
      { type: "defend", playerId: "p2", cardUids: [] },
      fullRegistry,
      rng
    );
    expect(hd.ok).toBe(true);
    if (!hd.ok) return;
    expect(hd.state.players[1].yen).toBe(0);
    expect(hd.state.players[1].hp).toBe(34); // 10 - 4 = 6 HP damage
  });

  it("handles Escudo Rachado, Espinhos de Vidro, and Manto de Fumaça", () => {
    const rng = createSeededRng(202);

    // Cracked mirror reflects fire attack
    const s1 = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      rng
    );
    const [fireUid] = setHand(s1, "p1", ["off_espada_fogo"]);
    const [crackUid] = setHand(s1, "p2", ["custom_escudo_rachado"]);
    const a1 = applyAction(
      s1,
      { type: "play_attack", playerId: "p1", cardUids: [fireUid], targetId: "p2" },
      fullRegistry,
      rng
    );
    if (!a1.ok) throw new Error(a1.error);
    const r1 = applyAction(
      a1.state,
      { type: "defend", playerId: "p2", cardUids: [crackUid] },
      fullRegistry,
      rng
    );
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    expect(r1.state.phase).toBe("awaiting_defense");
    expect(r1.state.pendingAction?.currentDefenderId).toBe("p1");

    // Cracked mirror doubles neutral physical attack (6 * 2 = 12)
    const s2 = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      rng
    );
    const [ironUid] = setHand(s2, "p1", ["off_espada_ferro"]);
    const [crackUid2] = setHand(s2, "p2", ["custom_escudo_rachado"]);
    const a2 = applyAction(
      s2,
      { type: "play_attack", playerId: "p1", cardUids: [ironUid], targetId: "p2" },
      fullRegistry,
      rng
    );
    if (!a2.ok) throw new Error(a2.error);
    const r2 = applyAction(
      a2.state,
      { type: "defend", playerId: "p2", cardUids: [crackUid2] },
      fullRegistry,
      rng
    );
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;
    expect(r2.state.players[1].hp).toBe(28); // 40 - 12

    // Espinhos de Vidro (DEF 12 vs ATK 6 => 6 true dmg to attacker)
    const s3 = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      rng
    );
    const [iron3] = setHand(s3, "p1", ["off_espada_ferro"]);
    const [thornUid] = setHand(s3, "p2", ["custom_espinhos_vidro"]);
    const a3 = applyAction(
      s3,
      { type: "play_attack", playerId: "p1", cardUids: [iron3], targetId: "p2" },
      fullRegistry,
      rng
    );
    if (!a3.ok) throw new Error(a3.error);
    const r3 = applyAction(
      a3.state,
      { type: "defend", playerId: "p2", cardUids: [thornUid] },
      fullRegistry,
      rng
    );
    expect(r3.ok).toBe(true);
    if (!r3.ok) return;
    expect(r3.state.players[1].hp).toBe(40);
    expect(r3.state.players[0].hp).toBe(34);

    // Manto de Fumaça halves damage (9 -> 4) and preserves hand count via redraw + normal draw
    const s4 = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      rng
    );
    const [steel4] = setHand(s4, "p1", ["off_espada_aco"]);
    const [cloakUid] = setHand(s4, "p2", [
      "custom_manto_fumaca",
      "off_clava_bronze",
      "off_escudo_couro"
    ]);
    const a4 = applyAction(
      s4,
      { type: "play_attack", playerId: "p1", cardUids: [steel4], targetId: "p2" },
      fullRegistry,
      rng
    );
    if (!a4.ok) throw new Error(a4.error);
    const r4 = applyAction(
      a4.state,
      { type: "defend", playerId: "p2", cardUids: [cloakUid] },
      fullRegistry,
      rng
    );
    expect(r4.ok).toBe(true);
    if (!r4.ok) return;
    expect(r4.state.players[1].hp).toBe(36); // 40 - floor(9/2) = 36
    expect(r4.state.players[1].hand.length).toBe(3);
  });

  it("handles Adrenalina, Bolsa Furada, Troca Equivalente, Imposto de Guerra, Contrato de Mercenário, and Devils", () => {
    const rng = createSeededRng(303);

    // Adrenalina lets Alice combine 2 primary weapons in same turn
    const sAdr = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      rng
    );
    const [adrUid, w1, w2] = setHand(sAdr, "p1", [
      "custom_pocao_adrenalina",
      "off_espada_ferro",
      "off_espada_aco"
    ]);
    sAdr.players[0].hp = 30;
    const uAdr = applyAction(
      sAdr,
      { type: "play_sundry", playerId: "p1", cardUid: adrUid, targetId: "p1" },
      fullRegistry,
      rng
    );
    expect(uAdr.ok).toBe(true);
    if (!uAdr.ok) return;
    expect(uAdr.state.players[0].hp).toBe(33);
    // Skip Bob's turn back to Alice? Wait: adrenaline ends at end of acting turn in real rules
    // So test direct adrenaline buff on Alice's active turn:
    const sCombo = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      rng
    );
    sCombo.players[0].buffs.push("adrenaline");
    const [cw1, cw2] = setHand(sCombo, "p1", ["off_espada_ferro", "off_espada_aco"]);
    const dual = applyAction(
      sCombo,
      { type: "play_attack", playerId: "p1", cardUids: [cw1, cw2], targetId: "p2" },
      fullRegistry,
      rng
    );
    expect(dual.ok).toBe(true);
    if (!dual.ok) return;
    expect(dual.state.pendingAction?.power).toBe(15);
    expect(dual.state.players[0].buffs).not.toContain("adrenaline");
    // Silence unused vars warning
    expect(w1).toBeTruthy();
    expect(w2).toBeTruthy();

    // Bolsa Furada on self draws 2; on enemy plants it & drains ¥1 on enemy's turn start
    const sPouch = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      rng
    );
    const [pouchSelf] = setHand(sPouch, "p1", ["custom_bolsa_furada"]);
    const ps = applyAction(
      sPouch,
      { type: "play_sundry", playerId: "p1", cardUid: pouchSelf, targetId: "p1" },
      fullRegistry,
      rng
    );
    expect(ps.ok).toBe(true);
    if (!ps.ok) return;
    expect(ps.state.players[0].hand.length).toBe(3); // 1 normal draw + 2 from self pouch

    const sPouch2 = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      rng
    );
    const [pouchEnemy] = setHand(sPouch2, "p1", ["custom_bolsa_furada"]);
    setHand(sPouch2, "p2", []);
    const pe = applyAction(
      sPouch2,
      { type: "play_sundry", playerId: "p1", cardUid: pouchEnemy, targetId: "p2" },
      fullRegistry,
      rng
    );
    expect(pe.ok).toBe(true);
    if (!pe.ok) return;
    expect(pe.state.phase).toBe("awaiting_defense");
    const peAllow = applyAction(
      pe.state,
      { type: "defend", playerId: "p2", cardUids: [] },
      fullRegistry,
      rng
    );
    expect(peAllow.ok).toBe(true);
    if (!peAllow.ok) return;
    expect(peAllow.state.players[1].hand.some((c) => c.cardId === "custom_bolsa_furada")).toBe(true);
    expect(peAllow.state.players[1].yen).toBe(19); // lost ¥1 at start of Bob's turn!

    // Troca Equivalente swaps HP & MP (after target allows reaction)
    const sSwap = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      rng
    );
    sSwap.players[0].hp = 12;
    sSwap.players[0].mp = 8;
    sSwap.players[1].hp = 38;
    sSwap.players[1].mp = 2;
    const [swapUid] = setHand(sSwap, "p1", ["custom_troca_equivalente"]);
    const swStart = applyAction(
      sSwap,
      { type: "play_miracle", playerId: "p1", cardUid: swapUid, targetId: "p2" },
      fullRegistry,
      rng
    );
    expect(swStart.ok).toBe(true);
    if (!swStart.ok) return;
    expect(swStart.state.phase).toBe("awaiting_defense");
    const sw = applyAction(
      swStart.state,
      { type: "defend", playerId: "p2", cardUids: [] },
      fullRegistry,
      rng
    );
    expect(sw.ok).toBe(true);
    if (!sw.ok) return;
    // Alice paid 6 MP (8 -> 2) then swapped with Bob (38, 2)
    expect(sw.state.players[0].hp).toBe(38);
    expect(sw.state.players[1].hp).toBe(12);
    expect(sw.state.players[1].mp).toBe(2);

    // Imposto de Guerra: broke player gives 1 random card to poorest other
    const sTax = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      rng
    );
    sTax.players[0].yen = 10;
    sTax.players[1].yen = 0;
    const [taxUid] = setHand(sTax, "p1", ["custom_imposto_guerra"]);
    setHand(sTax, "p2", ["off_clava_bronze", "off_espada_ferro"]);
    const tx = applyAction(
      sTax,
      { type: "play_miracle", playerId: "p1", cardUid: taxUid },
      fullRegistry,
      rng
    );
    expect(tx.ok).toBe(true);
    if (!tx.ok) return;
    expect(tx.state.players[0].yen).toBe(4);
    expect(tx.state.players[1].hand.length).toBe(1);
    expect(tx.state.players[0].hand.length).toBe(2); // 1 drawn + 1 seized from Bob

    // Contrato de Mercenário checks yen >= 10
    const sMerc = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      rng
    );
    const [mercUid] = setHand(sMerc, "p1", ["custom_contrato_mercenario"]);
    sMerc.players[0].yen = 5;
    const badMerc = applyAction(
      sMerc,
      { type: "play_sundry", playerId: "p1", cardUid: mercUid, targetId: "p1" },
      fullRegistry,
      rng
    );
    expect(badMerc.ok).toBe(false);
    sMerc.players[0].yen = 15;
    const okMerc = applyAction(
      sMerc,
      { type: "play_sundry", playerId: "p1", cardUid: mercUid, targetId: "p1" },
      fullRegistry,
      rng
    );
    expect(okMerc.ok).toBe(true);
    if (!okMerc.ok) return;
    expect(okMerc.state.players[0].yen).toBe(5);
    expect(okMerc.state.players[0].guardianId).not.toBeNull();

    // Apocalypse Devil trigger
    const sDev = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      rng,
      { apocalypseTurn: 1 }
    );
    maybeTriggerDevil(sDev, sDev.players[0], fullRegistry, () => 0.01);
    expect(sDev.log.some((e) => e.type === "devil")).toBe(true);
  });
});

describe("Teams mode, Boss Raid, and match statistics", () => {
  it("enforces ally protection, AoE enemy targeting, ally healing, and team victory", () => {
    const rng = createSeededRng(707);
    const state = createGame(
      [
        { id: "b1", name: "Azul 1", team: "blue" },
        { id: "b2", name: "Azul 2", team: "blue" },
        { id: "r1", name: "Verm 1", team: "red" },
        { id: "r2", name: "Verm 2", team: "red" }
      ],
      fullRegistry,
      rng,
      { mode: "teams" }
    );

    // b1 cannot attack ally b2 via trade sell
    const [sellUid, offerUid] = setHand(state, "b1", ["off_trade_sell", "off_clava_bronze"]);
    const badAllySell = applyAction(
      state,
      { type: "play_trade_sell", playerId: "b1", cardUid: sellUid, offeredCardUid: offerUid, targetId: "b2" },
      fullRegistry,
      rng
    );
    expect(badAllySell.ok).toBe(false);

    // b1 heals ally b2 with Poção de Cura -> tracks healingDone stat
    const [potUid] = setHand(state, "b1", ["off_pocao_cura"]);
    state.players[1].hp = 20;
    const healAlly = applyAction(
      state,
      { type: "play_sundry", playerId: "b1", cardUid: potUid, targetId: "b2" },
      fullRegistry,
      rng
    );
    expect(healAlly.ok).toBe(true);
    if (!healAlly.ok) return;
    expect(healAlly.state.players[1].hp).toBe(28);
    expect(healAlly.state.stats["b1"].healingDone).toBe(8);

    // AoE Chuva de Flechas from b2 only queues red enemies (r1, r2), never b1
    const [rainUid] = setHand(healAlly.state, "b2", ["off_chuva_flechas"]);
    const aoe = applyAction(
      healAlly.state,
      { type: "play_attack", playerId: "b2", cardUids: [rainUid] },
      fullRegistry,
      () => 0
    );
    expect(aoe.ok).toBe(true);
    if (!aoe.ok) return;
    const allTargets = [aoe.state.pendingAction!.currentDefenderId, ...aoe.state.pendingAction!.defenderQueue];
    expect(allTargets).toEqual(["r1", "r2"]);

    // Eliminate r2 and finish r1 -> Blue team wins
    aoe.state.players[2].hp = 1;
    aoe.state.players[3].alive = false;
    aoe.state.players[3].hp = 0;
    aoe.state.pendingAction!.defenderQueue = [];
    const finish = applyAction(
      aoe.state,
      { type: "defend", playerId: "r1", cardUids: [] },
      fullRegistry,
      () => 0
    );
    expect(finish.ok).toBe(true);
    if (!finish.ok) return;
    expect(finish.state.phase).toBe("finished");
    expect(finish.state.winnerTeam).toBe("blue");
    expect(finish.state.stats["b2"].damageDealt).toBe(5);
    expect(finish.state.stats["b2"].kills).toBe(1);
  });

  it("balances Boss Raid: Dark deals 4x instead of instant KO, Troca Equivalente blocked, Phase 2 enrages at <=50% HP", () => {
    const rng = createSeededRng(808);
    const state = createGame(
      [
        { id: "h1", name: "Herói", team: "blue" },
        { id: "boss_1", name: "Deus do Caos", team: "red", isBoss: true, isBot: true, startingHpOverride: 100 }
      ],
      fullRegistry,
      rng,
      { mode: "boss" }
    );

    // Troca Equivalente immune on boss
    const [swapUid] = setHand(state, "h1", ["custom_troca_equivalente"]);
    state.players[0].hp = 10;
    state.players[0].mp = 10;
    const swapStart = applyAction(
      state,
      { type: "play_miracle", playerId: "h1", cardUid: swapUid, targetId: "boss_1" },
      fullRegistry,
      rng
    );
    expect(swapStart.ok).toBe(true);
    if (!swapStart.ok) return;
    const swapRes = applyAction(
      swapStart.state,
      { type: "defend", playerId: "boss_1", cardUids: [] },
      fullRegistry,
      rng
    );
    expect(swapRes.ok).toBe(true);
    if (!swapRes.ok) return;
    expect(swapRes.state.players[1].hp).toBe(100);
    expect(swapRes.state.players[0].hp).toBe(10);

    // Dark Scythe (power 5) hits Boss for 5 * 4 = 20 instead of instant KO
    const darkState = createGame(
      [
        { id: "h1", name: "Herói", team: "blue" },
        { id: "boss_1", name: "Deus do Caos", team: "red", isBoss: true, isBot: true, startingHpOverride: 60 }
      ],
      fullRegistry,
      rng,
      { mode: "boss" }
    );
    const [scytheUid] = setHand(darkState, "h1", ["off_foice_trevas"]);
    const da = applyAction(
      darkState,
      { type: "play_attack", playerId: "h1", cardUids: [scytheUid], targetId: "boss_1" },
      fullRegistry,
      rng
    );
    if (!da.ok) throw new Error(da.error);
    const dd = applyAction(
      da.state,
      { type: "defend", playerId: "boss_1", cardUids: [] },
      fullRegistry,
      rng
    );
    expect(dd.ok).toBe(true);
    if (!dd.ok) return;
    expect(dd.state.players[1].alive).toBe(true);
    expect(dd.state.players[1].hp).toBe(40);

    // Crossing <=50% triggers Boss Phase 2 enrage!
    const enrageState = createGame(
      [
        { id: "h1", name: "Herói", team: "blue" },
        { id: "boss_1", name: "Deus do Caos", team: "red", isBoss: true, isBot: true, startingHpOverride: 60 }
      ],
      fullRegistry,
      rng,
      { mode: "boss" }
    );
    enrageState.players[1].hp = 35;
    const [swordUid] = setHand(enrageState, "h1", ["off_espada_ferro"]); // 6 dmg -> 29 HP <= 30
    const ea = applyAction(
      enrageState,
      { type: "play_attack", playerId: "h1", cardUids: [swordUid], targetId: "boss_1" },
      fullRegistry,
      rng
    );
    if (!ea.ok) throw new Error(ea.error);
    const ed = applyAction(
      ea.state,
      { type: "defend", playerId: "boss_1", cardUids: [] },
      fullRegistry,
      rng
    );
    expect(ed.ok).toBe(true);
    if (!ed.ok) return;
    expect(ed.state.players[1].bossPhase).toBe(2);
    expect(ed.state.players[1].buffs).toContain("adrenaline");
    expect(ed.state.log.some((e) => e.type === "boss_enrage")).toBe(true);
  });

  it("records detailed lastResolution snapshots with defense cards and effectBadges", () => {
    const rng = createSeededRng(123);
    const state = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );

    // 1. Damaged attack records attacker/defender cards, math, targetIds
    const p1Atk = setHand(state, "p1", ["off_espada_ferro"]); // ATK 6
    const p2Def = setHand(state, "p2", ["off_escudo_couro"]); // DEF 3
    const a1 = applyAction(state, { type: "play_attack", playerId: "p1", cardUids: p1Atk, targetId: "p2" }, registry, rng);
    if (!a1.ok) throw new Error(a1.error);
    expect(a1.state.lastResolution).toBeNull();
    const d1 = applyAction(a1.state, { type: "defend", playerId: "p2", cardUids: p2Def }, registry, rng);
    if (!d1.ok) throw new Error(d1.error);
    expect(d1.state.lastResolution).toMatchObject({
      kind: "attack",
      attackerId: "p1",
      defenderId: "p2",
      attackCardIds: ["off_espada_ferro"],
      defenseCardIds: ["off_escudo_couro"],
      attackPower: 6,
      defensePower: 3,
      outcome: "damage",
      finalDamage: 3,
      targetIds: ["p2"]
    });

    // 2. Blocked attack records exact armor card and outcome "blocked"
    const s2 = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );
    const a2Cards = setHand(s2, "p1", ["off_espada_ferro"]); // ATK 6
    const d2Cards = setHand(s2, "p2", ["off_armadura_ferro"]); // DEF 6
    const a2 = applyAction(s2, { type: "play_attack", playerId: "p1", cardUids: a2Cards, targetId: "p2" }, registry, rng);
    if (!a2.ok) throw new Error(a2.error);
    const d2 = applyAction(a2.state, { type: "defend", playerId: "p2", cardUids: d2Cards }, registry, rng);
    if (!d2.ok) throw new Error(d2.error);
    expect(d2.state.lastResolution).toMatchObject({
      kind: "attack",
      attackerId: "p1",
      defenderId: "p2",
      attackCardIds: ["off_espada_ferro"],
      defenseCardIds: ["off_armadura_ferro"],
      attackPower: 6,
      defensePower: 6,
      outcome: "blocked",
      finalDamage: 0,
      targetIds: ["p2"]
    });

    // 3. Sundry effect records defenderId, targetIds, and effectBadges
    const s3 = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );
    s3.players[1].hp = 20;
    const [potUid] = setHand(s3, "p1", ["off_pocao_cura"]);
    const effStart = applyAction(s3, { type: "play_sundry", playerId: "p1", cardUid: potUid, targetId: "p2" }, registry, rng);
    if (!effStart.ok) throw new Error(effStart.error);
    expect(effStart.state.phase).toBe("awaiting_defense");
    const eff = applyAction(effStart.state, { type: "defend", playerId: "p2", cardUids: [] }, registry, rng);
    if (!eff.ok) throw new Error(eff.error);
    expect(eff.state.lastResolution).toMatchObject({
      kind: "sundry",
      attackerId: "p1",
      defenderId: "p2",
      attackCardIds: ["off_pocao_cura"],
      defenseCardIds: [],
      outcome: "effect",
      targetIds: ["p2"]
    });
    expect(eff.state.lastResolution?.effectBadges).toContain("💚 +8 HP");
    expect(getPlayerView(eff.state, "p2").lastResolution?.effectBadges).toContain("💚 +8 HP");
  });

  it("executes new expansion triggers (self_damage, steal_mp_on_hit, discard_enemy_card, heal_defender_hp, drain_all_enemies_yen)", () => {
    const rng = createSeededRng(77);
    const state = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      rng
    );

    // 1. self_damage recoil (min 1 HP) with custom_lamina_sangrenta (ATK 10, recoil 3)
    state.players[0].hp = 2;
    const [sangUid] = setHand(state, "p1", ["custom_lamina_sangrenta"]);
    setHand(state, "p2", []);
    const a1 = applyAction(state, { type: "play_attack", playerId: "p1", cardUids: [sangUid], targetId: "p2" }, fullRegistry, rng);
    if (!a1.ok) throw new Error(a1.error);
    expect(a1.state.players[0].hp).toBe(1); // capped at min 1 HP
    const d1 = applyAction(a1.state, { type: "defend", playerId: "p2", cardUids: [] }, fullRegistry, rng);
    if (!d1.ok) throw new Error(d1.error);
    expect(d1.state.players[1].hp).toBe(30);

    // 2. steal_mp_on_hit (custom_bordao_monge: ATK 5, steal 2 MP) + heal_defender_hp (custom_manto_medico: DEF 4, +3 HP)
    const s2 = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      rng
    );
    s2.players[0].mp = 4;
    s2.players[1].mp = 6;
    s2.players[1].hp = 20;
    const [mongeUid] = setHand(s2, "p1", ["custom_bordao_monge"]);
    const [medUid] = setHand(s2, "p2", ["custom_manto_medico"]);
    const a2 = applyAction(s2, { type: "play_attack", playerId: "p1", cardUids: [mongeUid], targetId: "p2" }, fullRegistry, rng);
    if (!a2.ok) throw new Error(a2.error);
    const d2 = applyAction(a2.state, { type: "defend", playerId: "p2", cardUids: [medUid] }, fullRegistry, rng);
    if (!d2.ok) throw new Error(d2.error);
    expect(d2.state.players[0].mp).toBe(6);
    expect(d2.state.players[1].mp).toBe(4);
    expect(d2.state.players[1].hp).toBe(22); // 20 + 3 heal - 1 dmg

    // 3. discard_enemy_card (custom_mil_desarme: 3 MP, discard 2 cards)
    const s3 = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      rng
    );
    const [disUid] = setHand(s3, "p1", ["custom_mil_desarme"]);
    setHand(s3, "p2", ["off_espada_ferro", "off_escudo_couro", "off_clava_bronze"]);
    const r3Start = applyAction(s3, { type: "play_miracle", playerId: "p1", cardUid: disUid, targetId: "p2" }, fullRegistry, rng);
    if (!r3Start.ok) throw new Error(r3Start.error);
    const r3 = applyAction(r3Start.state, { type: "defend", playerId: "p2", cardUids: [] }, fullRegistry, rng);
    if (!r3.ok) throw new Error(r3.error);
    expect(r3.state.players[1].hand.length).toBe(1);

    // 4. drain_all_enemies_yen (custom_mil_tributo_real: 3 MP, steal up to 6 from each enemy)
    const s4 = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" },
        { id: "p3", name: "Carol" }
      ],
      fullRegistry,
      rng
    );
    s4.players[0].yen = 10;
    s4.players[1].yen = 8;
    s4.players[2].yen = 4;
    const [tribUid] = setHand(s4, "p1", ["custom_mil_tributo_real"]);
    setHand(s4, "p2", []);
    setHand(s4, "p3", []);
    const r4 = applyAction(s4, { type: "play_miracle", playerId: "p1", cardUid: tribUid }, fullRegistry, rng);
    if (!r4.ok) throw new Error(r4.error);
    expect(r4.state.players[0].yen).toBe(20); // 10 + 6 + 4
    expect(r4.state.players[1].yen).toBe(2);
    expect(r4.state.players[2].yen).toBe(0);
  });

  it("executes authentic God Field Guardians (defendable/reflectable attacks + moves) and Apocalypse Devils (10/20/30, Trickster, Grace Fairy)", () => {
    const rng = createSeededRng(404);

    // 1. Official Mars Guardian attack enters awaiting_defense & can be reflected with Super Mirror!
    const marsState = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );
    marsState.players[1].guardianId = "guard_fogo";
    const [mirUid] = setHand(marsState, "p1", ["off_super_espelho"]);
    const gPending = triggerOpponentsGuardians(marsState, "p1", registry, () => 0.1);
    expect(gPending).not.toBeNull();
    expect(gPending?.guardianMoveName).toBe("Sussurro de Fogo");
    marsState.pendingAction = gPending;
    marsState.phase = "awaiting_defense";
    const bounced = applyAction(
      marsState,
      { type: "defend", playerId: "p1", cardUids: [mirUid] },
      registry,
      () => 0.99
    );
    expect(bounced.ok).toBe(true);
    if (!bounced.ok) return;
    expect(bounced.state.pendingAction?.currentDefenderId).toBe("p2");
    expect(bounced.state.pendingAction?.guardianId).toBe("guard_fogo");

    // 2. Official Apocalypse Devils: Small (10), Medium (20), Great (30), Trickster (-2 cards), Grace Fairy (+10 HP/MP/¥)
    const testOfficialDevil = (id: string) => {
      const st = createGame(
        [
          { id: "p1", name: "Alice" },
          { id: "p2", name: "Bob" }
        ],
        registry,
        rng,
        { apocalypseTurn: 1 }
      );
      const reg = { ...registry, devils: registry.devils.filter((d) => d.id === id) };
      st.players[0].hp = 40;
      st.players[0].mp = 10;
      st.players[0].yen = 20;
      setHand(st, "p1", ["off_espada_ferro", "off_escudo_couro", "off_clava_bronze"]);
      maybeTriggerDevil(st, st.players[0], reg, () => 0.01);
      return st;
    };

    expect(testOfficialDevil("devil_fome").players[0].hp).toBe(30);
    expect(testOfficialDevil("devil_ganancia").players[0].hp).toBe(20);
    expect(testOfficialDevil("devil_praga").players[0].hp).toBe(10);
    expect(testOfficialDevil("devil_caos").players[0].hand.length).toBe(1);
    const fairy = testOfficialDevil("devil_vazio").players[0];
    expect(fairy.hp + fairy.mp + fairy.yen).toBe(80); // 40+10+20 + 10 blessing!

    // 3. Custom Devils: custom_devil_inveja (silence + -3 MP) & custom_devil_gula (-4 HP, -4 MP)
    const dState = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      rng,
      { apocalypseTurn: 1 }
    );
    const origDevils = fullRegistry.devils;
    const envyReg = { ...fullRegistry, devils: origDevils.filter((d) => d.id === "custom_devil_inveja") };
    dState.players[0].mp = 10;
    maybeTriggerDevil(dState, dState.players[0], envyReg, () => 0.01);
    expect(dState.players[0].statuses).toContain("silence");
    expect(dState.players[0].mp).toBe(7);

    const gluttonyReg = { ...fullRegistry, devils: origDevils.filter((d) => d.id === "custom_devil_gula") };
    dState.players[0].hp = 40;
    dState.players[0].mp = 7;
    maybeTriggerDevil(dState, dState.players[0], gluttonyReg, () => 0.01);
    expect(dState.players[0].hp).toBe(36);
    expect(dState.players[0].mp).toBe(3);

    // 4. Custom Guardians: custom_guard_fenix (first move Brasa Vital +4 HP at rng=0.05) & custom_guard_silva (first move Vinhas ATK3 defendable)
    const gState = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      rng
    );
    gState.players[0].hp = 30;
    gState.players[1].hp = 20;
    gState.players[1].guardianId = "custom_guard_fenix";
    const fRes = triggerOpponentsGuardians(gState, "p1", fullRegistry, () => 0.05);
    expect(fRes).toBeNull();
    expect(gState.players[1].hp).toBe(24);

    gState.players[1].guardianId = "custom_guard_silva";
    const sRes = triggerOpponentsGuardians(gState, "p1", fullRegistry, () => 0.05);
    expect(sRes).not.toBeNull();
    expect(sRes?.guardianMoveName).toBe("Vinhas");
    expect(sRes?.power).toBe(3);

    // 5. Custom Phenomena: custom_phen_aurora_boreal (+8 MP & cleanse) & custom_phen_equilibrio_cosmico (avg HP min 10)
    const pState = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      fullRegistry,
      rng
    );
    pState.players[0].mp = 5;
    pState.players[0].statuses.push("fog");
    pState.players[0].disease = "cold";
    pState.players[1].mp = 2;
    triggerPhenomenon(pState, fullRegistry, rng, "custom_phen_aurora_boreal");
    expect(pState.players[0].mp).toBe(13);
    expect(pState.players[0].statuses).toEqual([]);
    expect(pState.players[0].disease).toBeNull();
    expect(pState.players[1].mp).toBe(10);

    pState.players[0].hp = 10;
    pState.players[1].hp = 30;
    triggerPhenomenon(pState, fullRegistry, rng, "custom_phen_equilibrio_cosmico");
    expect(pState.players[0].hp).toBe(20);
    expect(pState.players[1].hp).toBe(20);
  });

  it("supports learned miracles (max 6), Buy/status reflections, block_miracle armor, and discard/offer rules", () => {
    const rng = createSeededRng(505);

    // 1. Learned Miracles: cast from hand -> learned -> re-cast infinitely with MP + draw 1; cap 6 shifts oldest
    const mState = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );
    mState.players[0].mp = 30;
    const [healUid] = setHand(mState, "p1", ["off_milagre_cura"]);
    const m1 = applyAction(mState, { type: "play_miracle", playerId: "p1", cardUid: healUid }, registry, rng);
    if (!m1.ok) throw new Error(m1.error);
    expect(m1.state.players[0].learnedMiracles).toEqual(["off_milagre_cura"]);
    expect(m1.state.players[0].hand.length).toBe(1); // drew 1 card

    // Pass Bob's turn and re-cast from learnedMiracles
    const bobPray = applyAction(m1.state, { type: "pray", playerId: "p2" }, registry, rng);
    if (!bobPray.ok) throw new Error(bobPray.error);
    const m2 = applyAction(
      bobPray.state,
      { type: "play_miracle", playerId: "p1", miracleCardId: "off_milagre_cura" },
      registry,
      rng
    );
    if (!m2.ok) throw new Error(m2.error);
    expect(m2.state.players[0].hp).toBe(64); // 40 + 12 + 12
    expect(m2.state.players[0].hand.length).toBe(2); // re-cast drew another card without losing hand!

    // Cap at 6 (7th shifts oldest)
    m2.state.players[0].learnedMiracles = [
      "off_milagre_cura",
      "off_milagre_purificacao",
      "off_milagre_chama",
      "off_milagre_onda",
      "off_milagre_clarao",
      "off_milagre_silencio"
    ];
    const mCapState = bobPray.state;
    mCapState.players[0].mp = 20;
    mCapState.players[0].learnedMiracles = [...m2.state.players[0].learnedMiracles];
    const [sonhoUid] = setHand(mCapState, "p1", ["off_milagre_sonho"]);
    const mCap = applyAction(
      mCapState,
      { type: "play_miracle", playerId: "p1", cardUid: sonhoUid, targetId: "p2" },
      registry,
      rng
    );
    if (!mCap.ok) throw new Error(mCap.error);
    expect(mCap.state.players[0].learnedMiracles.length).toBe(6);
    expect(mCap.state.players[0].learnedMiracles[0]).toBe("off_milagre_purificacao");
    expect(mCap.state.players[0].learnedMiracles[5]).toBe("off_milagre_sonho");

    // 2. Super Mirror reflects Buy so reflector becomes the new buyer!
    const buyRefState = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );
    const [buyUid] = setHand(buyRefState, "p1", ["off_trade_buy"]);
    const [smUid] = setHand(buyRefState, "p2", ["off_super_espelho"]);
    const bs = applyAction(
      buyRefState,
      { type: "play_trade_buy", playerId: "p1", cardUid: buyUid, targetId: "p2" },
      registry,
      rng
    );
    if (!bs.ok) throw new Error(bs.error);
    const br = applyAction(bs.state, { type: "defend", playerId: "p2", cardUids: [smUid] }, registry, rng);
    if (!br.ok) throw new Error(br.error);
    expect(br.state.pendingAction?.kind).toBe("buy");
    expect(br.state.pendingAction?.sourceId).toBe("p2");
    expect(br.state.pendingAction?.currentDefenderId).toBe("p1");
    const bAllow = applyAction(br.state, { type: "defend", playerId: "p1", cardUids: [] }, registry, rng);
    if (!bAllow.ok) throw new Error(bAllow.error);
    expect(bAllow.state.phase).toBe("awaiting_trade_buy");
    expect(bAllow.state.pendingTradeBuy?.buyerId).toBe("p2");
    expect(bAllow.state.pendingTradeBuy?.sellerId).toBe("p1");

    // 3. Escudo do Céu (block_miracle) blocks both status miracle (<Clarão>) and Light offensive miracle (<Raio de Luz>)
    const bmState = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );
    const [flashUid] = setHand(bmState, "p1", ["off_milagre_clarao"]);
    const [skyUid] = setHand(bmState, "p2", ["off_escudo_ceu"]);
    const fAtk = applyAction(
      bmState,
      { type: "play_miracle", playerId: "p1", cardUid: flashUid, targetId: "p2" },
      registry,
      rng
    );
    if (!fAtk.ok) throw new Error(fAtk.error);
    const fBlk = applyAction(fAtk.state, { type: "defend", playerId: "p2", cardUids: [skyUid] }, registry, rng);
    if (!fBlk.ok) throw new Error(fBlk.error);
    expect(fBlk.state.players[1].statuses).not.toContain("flash");
    expect(fBlk.state.lastResolution?.outcome).toBe("blocked");

    const lightState = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng
    );
    const [lightUid] = setHand(lightState, "p1", ["off_milagre_raio_luz"]);
    const [skyUid2] = setHand(lightState, "p2", ["off_escudo_ceu"]);
    const lAtk = applyAction(
      lightState,
      { type: "play_miracle", playerId: "p1", cardUid: lightUid, targetId: "p2" },
      registry,
      rng
    );
    if (!lAtk.ok) throw new Error(lAtk.error);
    const lBlk = applyAction(lAtk.state, { type: "defend", playerId: "p2", cardUids: [skyUid2] }, registry, rng);
    if (!lBlk.ok) throw new Error(lBlk.error);
    expect(lBlk.state.players[1].hp).toBe(40);
    expect(lBlk.state.lastResolution?.outcome).toBe("blocked");

    // 4. discard_cards: normal removes without drawing; Apocalypse Oferendar redraws same count
    const dNorm = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng,
      { apocalypseTurn: 100 }
    );
    const [du1, du2] = setHand(dNorm, "p1", ["off_clava_bronze", "off_escudo_couro", "off_espada_ferro"]);
    const dnRes = applyAction(dNorm, { type: "discard_cards", playerId: "p1", cardUids: [du1, du2] }, registry, rng);
    if (!dnRes.ok) throw new Error(dnRes.error);
    expect(dnRes.state.players[0].hand.length).toBe(1);

    const dApoc = createGame(
      [
        { id: "p1", name: "Alice" },
        { id: "p2", name: "Bob" }
      ],
      registry,
      rng,
      { apocalypseTurn: 1 }
    );
    const [au1, au2] = setHand(dApoc, "p1", ["off_clava_bronze", "off_escudo_couro", "off_espada_ferro"]);
    const daRes = applyAction(dApoc, { type: "discard_cards", playerId: "p1", cardUids: [au1, au2] }, registry, () => 0.99);
    if (!daRes.ok) throw new Error(daRes.error);
    expect(daRes.state.players[0].hand.length).toBe(3);
  });
});
