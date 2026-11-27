/** Golden yield curves per crop (M5-07): stress-weight integration + ceiling-vs-packet positioning.
 *
 * Locks the per-crop stress-integration weights (`sensitivitiesForCrop`), the
 * resulting daily-quality product on a fixed reference sample, and the
 * linear biological-yield response to seasonal quality. The ceiling table
 * positions each catalog `yield_ceiling` against the packet Poor/Typical/
 * Strong bands (Story County distributions): ceilings below Typical and
 * ceilings at/above Strong are recorded in CEILING_POSITION_NOTES for the
 * M13-10 calibration review (Lane A item 16). Values are provisional, not
 * blessed; if weights or ceilings move, update intentionally, never weaken.
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  dailyQualityProduct,
  sensitivitiesForCrop,
} from '../../../src/farmbench/engine/phenology.ts';
import { biologicalYield } from '../../../src/farmbench/engine/yield.ts';

/** Reference daily-quality sample for the integration check. */
const REFERENCE_SAMPLE = {
  waterQuality: 0.9,
  nutrientQuality: 0.8,
  thermalQuality: 0.85,
  pestQuality: 0.9,
  physicalQuality: 0.95,
  managementQuality: 0.9,
} as const;

/** Golden daily-quality products for the reference sample, per crop. */
const GOLDEN_QUALITY_PRODUCTS: Readonly<Record<string, number>> = {
  corn: 0.876687,
  corn_early: 0.876687,
  soybean: 0.885944,
  winter_wheat: 0.879851,
  oats: 0.882287,
  sorghum: 0.880773,
  sunflower: 0.882819,
  canola: 0.880297,
  barley: 0.88083,
  potato: 0.88032,
  sugar_beet: 0.878137,
  dry_bean: 0.877663,
  pumpkin: 0.877663,
  alfalfa: 0.886451,
  cover_mix: 0.88205,
  cut_flowers: 0.883498,
  sunflower_flowers: 0.882962,
};

/** Catalog ceilings in packet-comparable units: [crop, ceiling, unit, poor, typical, strong]. */
const CEILING_POSITION_TABLE: ReadonlyArray<
  readonly [string, number, string, number, number, number]
> = [
  ['corn', 220, 'bu', 135, 205, 240],
  ['corn_early', 195, 'bu', 120, 190, 225],
  ['soybean', 70, 'bu', 38, 62, 74],
  ['winter_wheat', 80, 'bu', 42, 72, 90],
  ['oats', 90, 'bu', 50, 85, 110],
  ['sorghum', 110, 'bu', 75, 115, 140],
  ['sunflower', 2200, 'lb', 1100, 1900, 2500],
  ['canola', 3000, 'lb', 1200, 2100, 2800],
  ['barley', 95, 'bu', 45, 75, 95],
  ['potato', 550, 'cwt', 210, 380, 480],
  ['sugar_beet', 35, 't', 18, 29, 36],
  ['dry_bean', 20, 'cwt', 12, 21, 28],
  ['pumpkin', 12.5, 't', 10, 18, 25],
  ['alfalfa', 6, 't', 2.5, 4.8, 6.2],
];

/**
 * Documented ceiling-position notes: ceilings below Typical cannot reach an
 * average packet year even in a perfect simulated season; ceilings at/above
 * Strong exceed the packet 90th percentile. Calibration input for Lane A.
 */
export const CEILING_POSITION_NOTES: Readonly<Record<string, string>> = {
  sorghum: 'ceiling 110 bu below packet Typical 115 bu',
  dry_bean: 'ceiling 20 cwt below packet Typical 21 cwt',
  pumpkin: 'ceiling 12.5 t below packet Typical 18 t',
  canola: 'ceiling 3000 lb above packet Strong 2800 lb (60 bu @ 50 lb/bu)',
  barley: 'ceiling 95 bu equals packet Strong 95 bu',
  potato: 'ceiling 550 cwt above packet Strong 480 cwt',
};

// @lat: [[unit-engine#Engine unit tests#golden yield curves (M5-07)]]
describe('golden yield curves (M5-07)', () => {
  test('per-crop stress weights sum to one and match the golden table', () => {
    const crops = Object.keys(GOLDEN_QUALITY_PRODUCTS);
    expect(crops).toHaveLength(17);
    for (const cropId of crops) {
      const weights = sensitivitiesForCrop(cropId);
      const total = weights.reduce((sum, weight) => sum + weight, 0);
      expect(Math.abs(total - 1) < 1e-9, `${cropId} weights sum`).toBe(true);
      const product = dailyQualityProduct({
        ...REFERENCE_SAMPLE,
        sensitivities: weights,
      });
      expect(product, `${cropId} quality product`).toBeCloseTo(
        GOLDEN_QUALITY_PRODUCTS[cropId] as number,
        6,
      );
    }
    // Unpublished crops stay neutral-uniform.
    expect(sensitivitiesForCrop('unknown_crop')).toEqual([
      1 / 6,
      1 / 6,
      1 / 6,
      1 / 6,
      1 / 6,
      1 / 6,
    ]);
  });

  test('biological yield scales linearly with seasonal quality', () => {
    // Corn ceiling 220 bu: quality ladder 0.5/0.7/0.85/1.0.
    expect(
      [0.5, 0.7, 0.85, 1].map((quality) => biologicalYield(220, quality)),
    ).toEqual([110, 154, 187, 220]);
    // A stressed season (0.5) never out-yields a strong one (0.95) at any ceiling.
    for (const [, ceiling] of CEILING_POSITION_TABLE.map(
      (row) => [row[0], row[1]] as const,
    )) {
      expect(biologicalYield(ceiling, 0.5)).toBeLessThan(
        biologicalYield(ceiling, 0.95),
      );
    }
  });

  test('ceilings clear Poor; positioning notes match the packet bands', () => {
    for (const [
      cropId,
      ceiling,
      ,
      poor,
      typical,
      strong,
    ] of CEILING_POSITION_TABLE) {
      expect(ceiling >= poor, `${cropId} ceiling clears Poor`).toBe(true);
      const note = CEILING_POSITION_NOTES[cropId];
      if (ceiling < typical || ceiling >= strong) {
        expect(note, `${cropId} has a positioning note`).toBeDefined();
      } else {
        expect(
          note,
          `${cropId} sits between Typical and Strong`,
        ).toBeUndefined();
      }
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(biologicalYield).not.toBeAny();
expectTypeOf(dailyQualityProduct).not.toBeAny();
expectTypeOf(sensitivitiesForCrop).not.toBeAny();
