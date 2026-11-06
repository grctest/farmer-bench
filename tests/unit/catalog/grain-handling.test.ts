import { describe, expect, test } from 'bun:test';
import {
  loadGrainHandlingCatalog,
  parseGrainHandlingCatalog,
} from '../../../src/farmbench/catalog/grain-handling.ts';

const catalog = await loadGrainHandlingCatalog();

describe('grain-handling catalog', () => {
  test('loads provisional crop profiles with explicit provenance', () => {
    expect(catalog.provenance).toContain('User-supplied');
    expect(catalog.profiles).toHaveLength(14);
    expect(
      catalog.profiles.find((profile) => profile.crop_id === 'corn'),
    ).toMatchObject({
      typical_harvest_moisture_pct: { min: 20, max: 28 },
      maturity_moisture_pct: { min: 30, max: 35 },
      field_drydown_rate_pct_per_day: { min: 0.5, max: 0.8 },
      field_rewet_pct_per_mm: 0.4,
      elevator_drying_gate_pct: 15,
      elevator_severe_moisture_pct: 22,
      short_term_holding_hours: { min: 24, max: 48 },
      safe_storage_moisture_pct: { min: 13, max: 15 },
      propane_gal_per_bu_per_moisture_point: { min: 0.02, max: 0.02 },
    });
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
