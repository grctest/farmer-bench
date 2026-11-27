/** Grain-handling catalog. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  loadGrainHandlingCatalog,
  parseGrainHandlingCatalog,
} from '../../../src/farmbench/catalog/grain-handling.ts';

const catalog = await loadGrainHandlingCatalog();

// @lat: [[unit-catalog#Catalog unit tests#grain-handling catalog]]
describe('grain-handling catalog', () => {
  test('loads provisional crop profiles with explicit provenance', () => {
    expect(catalog.provenance).toContain('User-supplied');
    expect(catalog.profiles).toHaveLength(16);
    expect(
      catalog.profiles.find((profile) => profile.crop_id === 'corn'),
    ).toMatchObject({
      typical_harvest_moisture_pct: { min: 20, max: 28 },
      maturity_moisture_pct: { min: 30, max: 35 },
      field_drydown_rate_pct_per_day: { min: 0.5, max: 0.8 },
      field_rewet_pct_per_mm: 0.4,
      elevator_drying_gate_pct: 15,
      elevator_severe_moisture_pct: 22,
      elevator_drying_fee_cents_per_bu_per_point: { min: 4, max: 8 },
      elevator_shrink_pct_per_moisture_point: { min: 1.3, max: 1.4 },
      short_term_holding_hours: { min: 24, max: 48 },
      safe_storage_moisture_pct: { min: 13, max: 15 },
      propane_gal_per_bu_per_moisture_point: { min: 0.02, max: 0.02 },
    });
    expect(
      catalog.profiles.find((profile) => profile.crop_id === 'soybean'),
    ).toMatchObject({
      elevator_drying_gate_pct: 13,
      elevator_shrink_pct_per_moisture_point: { min: 3, max: 3 },
    });
    for (const cropId of ['cut_flowers', 'sunflower_flowers']) {
      expect(
        catalog.profiles.find((profile) => profile.crop_id === cropId),
      ).toMatchObject({
        handling_class: 'ornamental',
        elevator_drying_gate_pct: null,
        elevator_shrink_pct_per_moisture_point: null,
        test_weight_lb_per_bu: null,
      });
    }
  });

  test('rejects duplicate crop profiles and reversed ranges', () => {
    const duplicate = structuredClone(catalog);
    const first = duplicate.profiles[0];
    if (first === undefined) {
      throw new Error('Grain-handling fixture unexpectedly has no profiles');
    }
    duplicate.profiles.push(first);
    expect(() => parseGrainHandlingCatalog(duplicate)).toThrow(
      /Duplicate grain-handling profile/,
    );

    const reversed = structuredClone(catalog);
    const corn = reversed.profiles.find(
      (profile) => profile.crop_id === 'corn',
    );
    if (corn === undefined) {
      throw new Error('Grain-handling fixture is missing corn');
    }
    corn.typical_harvest_moisture_pct.min = 30;
    expect(() => parseGrainHandlingCatalog(reversed)).toThrow(
      /Invalid typical_harvest_moisture_pct range/,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(loadGrainHandlingCatalog).not.toBeAny();
expectTypeOf(parseGrainHandlingCatalog).not.toBeAny();
