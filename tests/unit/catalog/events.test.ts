/** Event catalog references. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  loadEventsCatalog,
  parseEventsCatalog,
  totalAnnualHazard,
} from '../../../src/farmbench/catalog/events.ts';

/** Events reference valid systems and IDs; probability tables normalize. */
// @lat: [[unit-catalog#Catalog unit tests#event catalog references]]
describe('event catalog references', () => {
  test('shipped events have unique ids, valid systems, and normalized probabilities', async () => {
    const catalog = await loadEventsCatalog();
    expect(catalog.events.length).toBeGreaterThan(0);
    const ids = catalog.events.map((event) => event.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const event of catalog.events) {
      expect(event.annual_probability).toBeGreaterThanOrEqual(0);
      expect(event.annual_probability).toBeLessThanOrEqual(1);
      expect(Number.isFinite(event.annual_probability)).toBe(true);
      expect(event.duration_ticks).toBeGreaterThanOrEqual(1);
      expect(event.affected_systems.length).toBeGreaterThan(0);
    }
    expect(Number.isFinite(totalAnnualHazard(catalog))).toBe(true);
  });

  test('rejects duplicate event ids', async () => {
    const input = await loadEventsCatalog();
    const duplicate = structuredClone(input);
    const first = duplicate.events[0];
    const second = duplicate.events[1];
    if (first === undefined || second === undefined) {
      throw new Error('Event fixture has too few events');
    }
    second.id = first.id;
    expect(() => parseEventsCatalog(duplicate)).toThrow(/duplicates/);
  });

  test('rejects unknown affected systems', async () => {
    const input = await loadEventsCatalog();
    const bad = structuredClone(input);
    const first = bad.events[0];
    if (first === undefined) throw new Error('Event fixture has no events');
    first.affected_systems = ['unknown_system'];
    expect(() => parseEventsCatalog(bad)).toThrow(/unknown system/);
  });

  test('rejects unnormalized probabilities', async () => {
    const input = await loadEventsCatalog();
    const bad = structuredClone(input);
    const first = bad.events[0];
    if (first === undefined) throw new Error('Event fixture has no events');
    first.annual_probability = 1.5;
    expect(() => parseEventsCatalog(bad)).toThrow(/Invalid events catalog/);
  });

  test('rejects events with no affected systems', async () => {
    const input = await loadEventsCatalog();
    const bad = structuredClone(input);
    const first = bad.events[0];
    if (first === undefined) throw new Error('Event fixture has no events');
    first.affected_systems = [];
    expect(() => parseEventsCatalog(bad)).toThrow(/at least one system/);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(loadEventsCatalog).not.toBeAny();
expectTypeOf(parseEventsCatalog).not.toBeAny();
expectTypeOf(totalAnnualHazard).not.toBeAny();
