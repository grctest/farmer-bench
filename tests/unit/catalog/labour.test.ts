/** Labour catalog wage bands. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  loadLabourMarketCatalog,
  parseLabourMarketCatalog,
} from '../../../src/farmbench/catalog/labour.ts';

const input = await loadLabourMarketCatalog();

/** Wage bands pass sanity checks. */
// @lat: [[unit-catalog#Catalog unit tests#labour catalog wage bands]]
describe('labour catalog wage bands', () => {
  test('shipped bands are positive with min <= max and unique skills', () => {
    const catalog = parseLabourMarketCatalog(structuredClone(input));
    expect(catalog.wage_bands.length).toBeGreaterThan(0);
    const skills = catalog.wage_bands.map((band) => band.skill);
    expect(new Set(skills).size).toBe(skills.length);
    for (const band of catalog.wage_bands) {
      expect(band.min_cents_per_hour).toBeGreaterThan(0);
      expect(band.max_cents_per_hour).toBeGreaterThanOrEqual(
        band.min_cents_per_hour,
      );
    }
    expect(catalog.owner_operator.max_hours_per_day).toBeLessThanOrEqual(24);
    expect(catalog.owner_operator.overtime_multiplier).toBeGreaterThanOrEqual(
      1,
    );
  });

  test('rejects max-below-min bands', () => {
    const bad = structuredClone(input);
    const first = bad.wage_bands[0];
    if (first === undefined) throw new Error('Labour fixture has no bands');
    first.max_cents_per_hour = first.min_cents_per_hour - 1;
    expect(() => parseLabourMarketCatalog(bad)).toThrow(/max below min/);
  });

  test('rejects duplicate skills', () => {
    const bad = structuredClone(input);
    const first = bad.wage_bands[0];
    const second = bad.wage_bands[1];
    if (first === undefined || second === undefined) {
      throw new Error('Labour fixture has too few bands');
    }
    second.skill = first.skill;
    expect(() => parseLabourMarketCatalog(bad)).toThrow(/duplicates skill/);
  });

  test('rejects non-positive minimum wage', () => {
    const bad = structuredClone(input);
    const first = bad.wage_bands[0];
    if (first === undefined) throw new Error('Labour fixture has no bands');
    first.min_cents_per_hour = 0;
    expect(() => parseLabourMarketCatalog(bad)).toThrow(/must be positive/);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(loadLabourMarketCatalog).not.toBeAny();
expectTypeOf(parseLabourMarketCatalog).not.toBeAny();
