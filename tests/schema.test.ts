import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import Ajv from "ajv";
import { PAINTED_OFFICIAL_IDS } from "../web/art/cardArtMap";
import { BESPOKE_SVG_CARD_IDS } from "../web/components/ExpansionSvgArt";
import schema from "../cards/schema.json";
import weapons from "../cards/official/weapons.json";
import armors from "../cards/official/armors.json";
import miracles from "../cards/official/miracles.json";
import sundries from "../cards/official/sundries.json";
import trades from "../cards/official/trades.json";
import guardians from "../cards/official/guardians.json";
import phenomena from "../cards/official/phenomena.json";
import devils from "../cards/official/devils.json";
import customPack from "../cards/custom/custom_pack.json";
import expansionWeapons from "../cards/custom/expansion_weapons.json";
import expansionArmors from "../cards/custom/expansion_armors.json";
import expansionMiracles from "../cards/custom/expansion_miracles.json";
import expansionSundries from "../cards/custom/expansion_sundries.json";
import expansionTrades from "../cards/custom/expansion_trades.json";
import expansionGuardians from "../cards/custom/expansion_guardians.json";
import expansionPhenomena from "../cards/custom/expansion_phenomena.json";
import expansionDevils from "../cards/custom/expansion_devils.json";
import { loadCustomCards, loadFullRegistry, loadOfficialRegistry } from "../cards/index";

describe("Official and Custom cards schema validation", () => {
  const ajv = new Ajv({ allErrors: true });
  const validate = ajv.compile(schema);

  const files: Record<string, unknown> = {
    "weapons.json": weapons,
    "armors.json": armors,
    "miracles.json": miracles,
    "sundries.json": sundries,
    "trades.json": trades,
    "custom_pack.json": customPack,
    "expansion_weapons.json": expansionWeapons,
    "expansion_armors.json": expansionArmors,
    "expansion_miracles.json": expansionMiracles,
    "expansion_sundries.json": expansionSundries,
    "expansion_trades.json": expansionTrades
  };

  for (const [name, data] of Object.entries(files)) {
    it(`validates ${name} against cards/schema.json`, () => {
      const ok = validate(data);
      if (!ok) {
        console.error(validate.errors);
      }
      expect(ok).toBe(true);
    });
  }

  it("ensures exact catalog counts and unique prefixed IDs", () => {
    const registry = loadOfficialRegistry();
    expect(registry.cards.length).toBe(101);
    const seen = new Set<string>();
    for (const card of registry.cards) {
      expect(card.id.startsWith("off_")).toBe(true);
      expect(card.namespace).toBe("official");
      expect(card.weight).toBeGreaterThanOrEqual(1);
      expect(seen.has(card.id)).toBe(false);
      seen.add(card.id);
    }

    const customCards = loadCustomCards();
    expect(customCards.length).toBe(256);
    const seenNames = new Set<string>(registry.cards.map((c) => c.name.toLowerCase()));
    for (const card of customCards) {
      expect(card.id.startsWith("custom_")).toBe(true);
      expect(card.namespace).toBe("custom");
      expect(card.weight).toBeGreaterThanOrEqual(1);
      expect(seen.has(card.id)).toBe(false);
      expect(seenNames.has(card.name.toLowerCase())).toBe(false);
      seen.add(card.id);
      seenNames.add(card.name.toLowerCase());
    }

    const full = loadFullRegistry();
    expect(full.cards.length).toBe(357);
  });

  it("maintains balanced draw weights and power budgets across the 357-card deck", () => {
    const full = loadFullRegistry();
    const totalWeight = full.cards.reduce((s, c) => s + c.weight, 0);
    const typeW: Record<string, number> = {};
    const elW: Record<string, number> = {};

    for (const c of full.cards) {
      typeW[c.type] = (typeW[c.type] ?? 0) + c.weight;
      elW[c.element] = (elW[c.element] ?? 0) + c.weight;

      if (c.type === "weapon" && c.mpCost === 0 && (c.accuracy ?? 100) === 100) {
        const hasDrawback = c.triggers.some(
          (t) => t.effect === "self_damage" || t.effect === "chance_discard_self"
        );
        if (!hasDrawback) {
          expect(c.power, `${c.id} exceeds 0-MP/100%-acc weapon budget`).toBeLessThanOrEqual(11);
        }
      }
      if (c.type === "armor" && c.mpCost === 0) {
        expect(c.power, `${c.id} exceeds 0-MP armor budget`).toBeLessThanOrEqual(14);
      }
    }

    const pct = (w: number) => (w * 100) / totalWeight;
    expect(pct(typeW.weapon)).toBeGreaterThanOrEqual(34);
    expect(pct(typeW.weapon)).toBeLessThanOrEqual(42);
    expect(pct(typeW.armor)).toBeGreaterThanOrEqual(27);
    expect(pct(typeW.armor)).toBeLessThanOrEqual(35);
    expect(pct(typeW.sundry)).toBeGreaterThanOrEqual(12);
    expect(pct(typeW.sundry)).toBeLessThanOrEqual(19);
    expect(pct(typeW.miracle)).toBeGreaterThanOrEqual(10);
    expect(pct(typeW.miracle)).toBeLessThanOrEqual(17);
    expect(pct(typeW.trade)).toBeGreaterThanOrEqual(2);
    expect(pct(typeW.trade)).toBeLessThanOrEqual(5.5);

    expect(pct(elW.none)).toBeGreaterThanOrEqual(46);
    expect(pct(elW.none)).toBeLessThanOrEqual(60);
    for (const el of ["fire", "water", "wood", "earth"]) {
      expect(pct(elW[el]), `${el} weight pct`).toBeGreaterThanOrEqual(5.5);
      expect(pct(elW[el]), `${el} weight pct`).toBeLessThanOrEqual(11.5);
    }
    expect(Math.abs(pct(elW.fire) - pct(elW.water))).toBeLessThanOrEqual(2.5);
    expect(Math.abs(pct(elW.wood) - pct(elW.earth))).toBeLessThanOrEqual(2.5);
    expect(pct(elW.dark)).toBeLessThanOrEqual(5.5);
  });

  it("ensures every non-trade card, guardian, phenomenon, and devil has unique artwork (351 WebPs + 42 bespoke SVGs)", () => {
    const full = loadFullRegistry();
    const artDir = resolve(process.cwd(), "web/public/art");

    const allWeapons = full.cards.filter((c) => c.type === "weapon");
    const allArmors = full.cards.filter((c) => c.type === "armor");
    const allMiracles = full.cards.filter((c) => c.type === "miracle");
    const allSundries = full.cards.filter((c) => c.type === "sundry");

    expect(allWeapons.length).toBe(131);
    expect(allArmors.length).toBe(107);
    expect(allMiracles.length).toBe(62);
    expect(allSundries.length).toBe(51);

    const seenFiles = new Set<string>();
    const verifyUniqueWebp = (id: string) => {
      const filePath = resolve(artDir, `${id}.webp`);
      expect(existsSync(filePath), `Missing unique artwork file: ${filePath}`).toBe(true);
      expect(seenFiles.has(filePath), `Duplicate artwork file: ${filePath}`).toBe(false);
      seenFiles.add(filePath);
    };

    let paintedMiracles = 0;
    let svgMiracles = 0;
    let paintedSundries = 0;
    let svgSundries = 0;

    for (const c of full.cards) {
      if (c.type === "trade") continue;
      const inPainted = PAINTED_OFFICIAL_IDS.has(c.id);
      const inSvg = BESPOKE_SVG_CARD_IDS.has(c.id);
      expect(inPainted && inSvg, `${c.id} in both painted and SVG sets`).toBe(false);
      expect(inPainted || inSvg, `${c.id} missing unique art`).toBe(true);

      if (inPainted) {
        verifyUniqueWebp(c.id);
        if (c.type === "miracle") paintedMiracles++;
        if (c.type === "sundry") paintedSundries++;
      } else {
        if (c.type === "miracle") svgMiracles++;
        if (c.type === "sundry") svgSundries++;
      }
    }

    expect(paintedMiracles).toBe(52);
    expect(svgMiracles).toBe(10);
    expect(paintedSundries).toBe(19);
    expect(svgSundries).toBe(32);
    expect(BESPOKE_SVG_CARD_IDS.size).toBe(42);

    for (const g of full.guardians) verifyUniqueWebp(g.id);
    for (const p of full.phenomena) verifyUniqueWebp(p.id);
    for (const d of full.devils) verifyUniqueWebp(d.id);

    expect(seenFiles.size).toBe(351);
  });

  it("validates official and full guardians, phenomena, and devils catalogs", () => {
    expect(guardians.length).toBe(10);
    expect(expansionGuardians.length).toBe(6);
    expect(phenomena.length).toBe(10);
    expect(expansionPhenomena.length).toBe(6);
    expect(devils.length).toBe(5);
    expect(expansionDevils.length).toBe(5);

    const official = loadOfficialRegistry();
    expect(official.guardians.length).toBe(10);
    expect(official.phenomena.length).toBe(10);
    expect(official.devils.length).toBe(5);

    const full = loadFullRegistry();
    expect(full.guardians.length).toBe(16);
    expect(new Set(full.guardians.map((g) => g.id)).size).toBe(16);
    expect(new Set(full.guardians.map((g) => g.name.toLowerCase())).size).toBe(16);

    expect(full.phenomena.length).toBe(16);
    expect(new Set(full.phenomena.map((p) => p.id)).size).toBe(16);
    expect(new Set(full.phenomena.map((p) => p.name.toLowerCase())).size).toBe(16);

    expect(full.devils.length).toBe(10);
    expect(new Set(full.devils.map((d) => d.id)).size).toBe(10);
    expect(new Set(full.devils.map((d) => d.name.toLowerCase())).size).toBe(10);
  });
});
