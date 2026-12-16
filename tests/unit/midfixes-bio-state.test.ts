/** Remaining Medium/Low bio-entity regressions: layer growth calibration and duplicated species caps. */
import { describe, expect, test } from 'bun:test';
import { HERD_HOUSING_CAPS } from '../../src/farmbench/engine/livestock-constants.ts';
import {
  SPECIES_GROWTH_CURVES,
  weightAtAgeKg,
} from '../../src/farmbench/engine/livestock-growth.ts';
import { HERD_CAPACITY_CAPS } from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

// @lat: [[unit#Unit test suite#midfixes-bio-state]]
describe('LH-13 — layer market weight reaches the published mature weight', () => {
  test('a layer reaches 2.0 kg at day 126 and does not jump afterwards', () => {
    const curve = SPECIES_GROWTH_CURVES['layer'];
    expect(curve).toBeDefined();
    expect(curve?.marketWeightKg).toBe(curve?.matureWeightKg);
    expect(weightAtAgeKg('layer', 126)).toBeCloseTo(2, 6);
    expect(weightAtAgeKg('layer', 300)).toBeCloseTo(2, 6);
    expect(weightAtAgeKg('layer', 0)).toBeCloseTo(0.04, 6);
  });
});

describe('BR-13 / DC-11 — duplicated species capacity maps stay in sync', () => {
  test('engine housing caps and buy-side caps agree for every species', () => {
    const species = new Set([
      ...Object.keys(HERD_HOUSING_CAPS),
      ...Object.keys(HERD_CAPACITY_CAPS),
    ]);
    expect(species.size).toBeGreaterThan(0);
    for (const id of species) {
      expect(HERD_HOUSING_CAPS[id]).toBe(HERD_CAPACITY_CAPS[id]);
    }
  });
});
