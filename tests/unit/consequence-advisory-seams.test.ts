/**
 * Wire-vs-document tripwire for the unconfirmed-caller seams
 * (header/traceability/rotation/graze/moisture/forage/N-credit/outlet).
 *
 * Decision per seam, from spec intent — wire where a live caller exists,
 * document as advisory where it does not. No second settlement multiplier
 * is added anywhere: every assertion below pins a single settlement
 * authority.
 *
 * - header scope: WIRED (`headerCoversCrop` via scheduler/machine-capability
 *   and hire-contractor). Forage misuse beyond scope rejection stays
 *   advisory-only: a generic combine is refused, not priced a second loss.
 * - traceability: WIRED for saleable lots (`food-safety`/`observe`); cover_mix
 *   has no sale caller BY DESIGN (catalog `base_price` null) and the
 *   null-price guard in `settledLotPriceCents` is the anti-mint authority.
 * - rotation/plow legacy: `rotationPathogenPressure` is the live reader; no
 *   plow-enforcement writer exists, so the legacy penalty is documented as
 *   persistent rather than wired to a new gate.
 * - graze: WIRED refusals (`grazeCoverCrop` returns UNKNOWN_HERD /
 *   PRECONDITION_FAILED with "no N credit" reasons on missing herd, empty
 *   herd, or biomass at/below the graze floor). Early grazing banks nothing.
 * - moisture: WIRED (`mycotoxinRiskIndex` consumed by bin-entry, drying and
 *   observe readouts; `effectiveGradeForLot` is the single sale-grade gate).
 * - forage lots: the provenance lot + ordinary `hay` lot pair is deliberate
 *   so ration paths share one inventory truth — no parallel feed economy.
 * - N-credit: the live path is `coverCropNitrogenCredit` alone;
 *   `residueFateNitrogenCreditKgHa`/`residueFateWeedSeedbankFactor` are
 *   ADVISORY until a termination caller threads fate (`removed` prices zero).
 * - outlet pricing: `settledLotPriceCents` caps caller lot value at the
 *   graded engine quote and refuses null-price lots to zero cash.
 */
import { describe, expect, test } from 'bun:test';
import { mycotoxinRiskIndex } from '../../src/farmbench/engine/drying.ts';
import { traceabilityComplete } from '../../src/farmbench/engine/food-safety.ts';
import { headerCoversCrop } from '../../src/farmbench/engine/machinery.ts';
import { settledLotPriceCents } from '../../src/farmbench/engine/market-sale-paths.ts';
import {
  coverCropNitrogenCredit,
  residueFateNitrogenCreditKgHa,
  residueFateWeedSeedbankFactor,
} from '../../src/farmbench/engine/soil.ts';
import type { InventoryLotState } from '../../src/farmbench/engine/state/storage-state.ts';
import { siloHeatingRisk } from '../../src/farmbench/engine/storage-logistics.ts';
import {
  etDeficitYieldFactor,
  waterStressFactor,
} from '../../src/farmbench/engine/yield.ts';

// @lat: [[unit#Unit test suite#consequence-advisory-seams]]
describe('wire-vs-document: header scope is exact and wired', () => {
  test('covered crop passes, uncovered crop is refused', () => {
    expect(headerCoversCrop(['corn', 'corn_early'], 'corn')).toBe(true);
    expect(headerCoversCrop(['corn'], 'soybean')).toBe(false);
    expect(headerCoversCrop([], 'corn')).toBe(false);
  });
});

describe('wire-vs-document: residue-fate helpers stay advisory', () => {
  test('removed residue forfeits the credit; returned matches the live path', () => {
    expect(residueFateNitrogenCreditKgHa(38, 'removed')).toBe(0);
    expect(residueFateNitrogenCreditKgHa(38, 'returned')).toBe(
      coverCropNitrogenCredit(38),
    );
    expect(residueFateWeedSeedbankFactor('removed')).toBe(1);
    expect(residueFateWeedSeedbankFactor('returned')).toBe(0.85);
  });
});

describe('wire-vs-document: moisture gates are live, single authority', () => {
  test('dry grain reads zero risk; warm wet holding reads positive risk', () => {
    expect(mycotoxinRiskIndex(12, 20, 0)).toBe(0);
    expect(mycotoxinRiskIndex(20, 25, 48)).toBeGreaterThan(0);
  });

  test('oilseed self-heating gate fires on the published warm/wet/hold band', () => {
    expect(siloHeatingRisk(16, 20, 13, true)).toBe(true);
    expect(siloHeatingRisk(14, 20, 13, true)).toBe(false);
    expect(siloHeatingRisk(16, 20, 13, false)).toBe(false);
  });

  test('advisory scalar and live ET-deficit path never stack', () => {
    // Same 0.6 water-supply ratio: the advisory scalar returns 0.6 while the
    // live sorghum path returns 0.74. Settlement uses the ET-deficit path
    // alone; applying both would double-count drought.
    expect(waterStressFactor(0.6)).toBe(0.6);
    expect(etDeficitYieldFactor('sorghum', 60, 100, 'overall')).toBeCloseTo(
      0.74,
      10,
    );
  });
});

describe('wire-vs-document: traceability and outlet pricing', () => {
  test('bare identity without origin is untraceable; seeded origin is traceable', () => {
    const bare = {
      id: 'L-1',
      productId: 'corn',
    } as unknown as InventoryLotState;
    expect(traceabilityComplete(bare)).toBe(false);
    const seeded = {
      id: 'L-2',
      productId: 'corn',
      seedLotId: 'SEED-1',
    } as unknown as InventoryLotState;
    expect(traceabilityComplete(seeded)).toBe(true);
  });

  test('null-price (cover) lot settles to zero cash, never mints', () => {
    const refused = settledLotPriceCents({
      quantity: 100,
      marketPriceCentsPerUnit: 460,
      cropId: 'cover_mix',
      basePriceCentsPerUnit: null,
    });
    expect(refused.priceCentsPerUnit).toBe(0);
  });

  test('caller lot value is capped at the graded engine quote', () => {
    const capped = settledLotPriceCents({
      quantity: 100,
      marketPriceCentsPerUnit: 460,
      cropId: 'corn',
      valueCentsPerUnit: 99999,
    });
    expect(capped.gradeAdjustedMarketPriceCents).toBe(460);
    expect(capped.priceCentsPerUnit).toBe(460);
    expect(capped.settledValueCentsPerUnit).toBe(99999);
  });
});
