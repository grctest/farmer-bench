/**
 * Tripwire for F-CORN-04 / F-SOY-02 / F-OATS-04 (economic calibration gap).
 *
 * THEORY (minimal authoritative basis for a profitable dual-role baseline):
 * settlement already prices the dual roles from catalog truth — soybean banks
 * a 40 lb/ac N credit with a consecutive-soybean guard, grants a +2% rotation
 * quality credit to eligible successors, and settles pollination at ±3.75%
 * (sensitivity 0.25) — but profitability needs EXTERNAL calibration this repo
 * cannot invent: yields from USDA NASS county/APM records (spec §4.1 fixes
 * APH corn 180 / soybean 55 / wheat 65), fixed costs from ISU Extension
 * Ag Decision Maker / USDA ERS Commodity Costs and Returns, and prices from
 * USDA AMS spot plus the local elevator basis. Current catalog prices
 * (corn 460¢, soybean 1150¢, oats 400¢, all `spot_reference`, confidence
 * low) and the provisional 20% harvest-cost / 10%-of-gross seed / 0.85
 * growing-haircut rates are committed estimates, not calibrated truth.
 *
 * What a profitable baseline would require (NOT done here): real harvested
 * lots in the reference run (all three seeds currently harvest zero lots and
 * post profit −23,045,970 / −27,508,202 / −16,597,981¢) plus calibrated
 * fixed costs — never a live retune of prices/yields to force the flag.
 *
 * This test documents the gap and pins current calibration; it alters no
 * settlement and changes no golden.
 */

import { beforeAll, describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  PROVISIONAL_GROWING_CROP_HAIRCUT,
  PROVISIONAL_HARVEST_COST_RATE,
} from '../../src/farmbench/engine/crop-valuation.ts';
import { WATER_STRESS_KY } from '../../src/farmbench/engine/yield.ts';

// @lat: [[unit#Unit test suite#consequence-economics-calibration]]
let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;
beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function cropById(id: string) {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  const crop = catalog.crops.crops.find((candidate) => candidate.id === id);
  if (crop === undefined) throw new Error(`missing catalog crop ${id}`);
  return crop;
}

/** Published floor from scripts/check-reference-year.ts (cited, not imported). */
const PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1;

describe('F-CORN-04/F-SOY-02/F-OATS-04 economic calibration tripwire', () => {
  test('catalog spot bases and ceilings are the pinned provisional estimates', () => {
    expect(cropById('corn').base_price?.amount_cents).toBe(460);
    expect(cropById('corn_early').base_price?.amount_cents).toBe(460);
    expect(cropById('soybean').base_price?.amount_cents).toBe(1150);
    expect(cropById('oats').base_price?.amount_cents).toBe(400);
    expect(cropById('sorghum').base_price?.amount_cents).toBe(450);
    expect(cropById('corn').yield_ceiling?.quantity).toBe(220);
    expect(cropById('corn_early').yield_ceiling?.quantity).toBe(195);
    expect(cropById('soybean').yield_ceiling?.quantity).toBe(70);
    expect(cropById('oats').yield_ceiling?.quantity).toBe(90);
    expect(cropById('sorghum').yield_ceiling?.quantity).toBe(110);
  });

  test('nitrogen references pin the fertilizer-need inputs, not total demand', () => {
    expect(cropById('corn').nitrogen_reference_lb_ac).toBe(148);
    expect(cropById('soybean').nitrogen_credit_lb_ac).toBe(40);
    expect(cropById('soybean').nitrogen_reference_lb_ac).toBe(30);
    expect(cropById('oats').nitrogen_reference_lb_ac).toBe(60);
    expect(cropById('sorghum').nitrogen_reference_lb_ac).toBe(100);
  });

  test('provisional valuation rates are unchanged (no live retune)', () => {
    expect(PROVISIONAL_HARVEST_COST_RATE).toBe(0.2);
    expect(PROVISIONAL_GROWING_CROP_HAIRCUT).toBe(0.85);
    expect(WATER_STRESS_KY.sorghum.overall).toBe(0.65);
  });

  test('reference year stays unprofitable on seeds 1-3 under current calibration', () => {
    const artifactUrl = new URL(
      '../../docs/reference/scripted-year-baseline.json',
      import.meta.url,
    );
    const artifact = JSON.parse(readFileSync(artifactUrl, 'utf8')) as {
      readonly attempts: readonly {
        readonly seed: string;
        readonly profitCents: number;
        readonly profitable: boolean;
      }[];
    };
    expect(artifact.attempts).toHaveLength(3);
    const bySeed = new Map(artifact.attempts.map((a) => [a.seed, a]));
    expect(bySeed.get('1')?.profitCents).toBe(-23045970);
    expect(bySeed.get('2')?.profitCents).toBe(-27508202);
    expect(bySeed.get('3')?.profitCents).toBe(-16597981);
    for (const attempt of artifact.attempts) {
      // Bidirectional flag check mirrors scripts/check-reference-year.ts: a
      // hand-set `true` below the one-cent floor must fail.
      expect(attempt.profitable).toBe(
        attempt.profitCents >= PUBLISHED_PROFITABILITY_FLOOR_CENTS,
      );
      expect(attempt.profitable).toBe(false);
    }
  });
});
