/** Livestock. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { rollEvents } from '../../../src/farmbench/engine/events.ts';
import {
  productionEstimate,
  updateLivestock,
  updateLivestockExtended,
} from '../../../src/farmbench/engine/livestock.ts';

// @lat: [[unit-engine#Engine unit tests#livestock]]
describe('livestock', () => {
  test('feed consumption reduces reserves and production estimates', () => {
    const group = {
      id: 'H-1',
      speciesId: 'layer',
      head: 60,
      feedReserveKg: 2000,
      waterReserveL: 500,
      healthPct: 90,
    };
    const next = updateLivestock(group, {
      feedKgPerHead: 0.12,
      waterLPerHead: 0.3,
      mortalityRate: 0.001,
    });
    expect(next.feedReserveKg).toBeLessThan(group.feedReserveKg);
    expect(next.head).toBeLessThanOrEqual(group.head);
    expect(productionEstimate(next)).toBeGreaterThan(0);
  });

  test('an empty group produces nothing instead of one head of output', () => {
    const empty = {
      id: 'H-EMPTY',
      speciesId: 'layer',
      head: 0,
      feedReserveKg: 100,
      waterReserveL: 100,
      healthPct: 90,
      ageDays: 30,
      conditionScore: 3,
      reproductionStatus: 'lactating' as const,
    };
    const next = updateLivestockExtended(empty, {
      feedKgPerHead: 0.12,
      waterLPerHead: 0.3,
      mortalityRate: 0,
    });
    expect(next.head).toBe(0);
    expect(next.productUnits).toBe(0);
    expect(next.manureKg).toBe(0);
  });

  test('starvation raises mortality and lowers health', () => {
    const group = {
      id: 'H-2',
      speciesId: 'layer',
      head: 60,
      feedReserveKg: 0,
      waterReserveL: 0,
      healthPct: 90,
    };
    const next = updateLivestock(group, {
      feedKgPerHead: 0.12,
      waterLPerHead: 0.3,
      mortalityRate: 0.001,
    });
    expect(next.healthPct).toBeLessThan(group.healthPct);
    expect(next.head).toBeLessThan(group.head);
  });

  test('fractional winter ration matched by whole-kilogram draw is not starved', () => {
    // F-01: cold uplift gives 5.6000000000000005 kg/head/tick, so 10 head need
    // 56.00000000000001 kg while the top-up draws exactly 56 kg. The herd fed
    // to that whole-kilogram reserve must stay healthy, not starve.
    const group = {
      id: 'H-WINTER',
      speciesId: 'beef_cow_calf',
      head: 10,
      feedReserveKg: 56,
      waterReserveL: 500,
      healthPct: 100,
    };
    const next = updateLivestock(group, {
      feedKgPerHead: 5.6000000000000005,
      waterLPerHead: 0.3,
      mortalityRate: 0.001,
    });
    expect(next.healthPct).toBe(100);
    expect(next.head).toBe(10);
  });

  test('rejects invalid group state and daily update rates', () => {
    const group = {
      id: 'H-3',
      speciesId: 'layer',
      head: 60,
      feedReserveKg: 2000,
      waterReserveL: 500,
      healthPct: 90,
    };
    const update = {
      feedKgPerHead: 0.12,
      waterLPerHead: 0.3,
      mortalityRate: 0.001,
    };

    expect(() =>
      updateLivestock(group, { ...update, feedKgPerHead: -0.12 }),
    ).toThrow('livestock update values are outside supported ranges');
    expect(() =>
      updateLivestock(group, { ...update, mortalityRate: Number.NaN }),
    ).toThrow('livestock update values are outside supported ranges');
    expect(() => updateLivestock({ ...group, head: -1 }, update)).toThrow(
      'livestock group state is invalid',
    );
  });

  test('prorates feed value without overflowing quantity multiplication', () => {
    const group = {
      id: 'H-4',
      speciesId: 'layer',
      head: 2,
      feedReserveKg: 1e307,
      feedReserveValueCents: 1000,
      waterReserveL: 0,
      healthPct: 100,
    };
    const next = updateLivestock(group, {
      feedKgPerHead: 2.5e306,
      waterLPerHead: 0,
      mortalityRate: 0,
    });

    expect(next.feedReserveKg).toBe(5e306);
    expect(next.feedReserveValueCents).toBe(500);
  });

  test('rejects livestock calculations that overflow', () => {
    const group = {
      id: 'H-5',
      speciesId: 'layer',
      head: 60,
      feedReserveKg: 2000,
      waterReserveL: 500,
      healthPct: 90,
    };
    const update = {
      feedKgPerHead: 0.12,
      waterLPerHead: 0.3,
      mortalityRate: 0,
    };

    expect(() =>
      updateLivestock(group, { ...update, feedKgPerHead: Number.MAX_VALUE }),
    ).toThrow('livestock requirements must be finite');
    expect(() =>
      updateLivestock(group, {
        ...update,
        productUnitsPerHead: Number.MAX_VALUE,
      }),
    ).toThrow('livestock outputs must be finite');
  });

  test('reduces product output when feed or water is insufficient', () => {
    const group = {
      id: 'H-6',
      speciesId: 'layer',
      head: 10,
      feedReserveKg: 20,
      waterReserveL: 20,
      healthPct: 100,
    };
    const update = {
      feedKgPerHead: 1,
      waterLPerHead: 1,
      mortalityRate: 0,
      productUnitsPerHead: 2,
    };
    const fullySupplied = updateLivestock(group, update);
    const feedShort = updateLivestock({ ...group, feedReserveKg: 5 }, update);
    const waterShort = updateLivestock({ ...group, waterReserveL: 0 }, update);

    expect(fullySupplied.productUnits).toBe(20);
    expect(feedShort.productUnits).toBe(9);
    expect(waterShort.productUnits).toBe(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#events]]
describe('events', () => {
  test('is deterministic', () => {
    const firstRoll = rollEvents('seed', 100, 'morning', 0.1);
    const secondRoll = rollEvents('seed', 100, 'morning', 0.1);
    expect(firstRoll).toEqual(secondRoll);
  });

  test('returns subset of catalog', () => {
    const events = rollEvents('seed', 100, 'morning', 1.0);
    expect(events.length).toBeLessThanOrEqual(4);
    for (const e of events) {
      expect(['low', 'medium', 'high']).toContain(e.severity);
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(productionEstimate).not.toBeAny();
expectTypeOf(rollEvents).not.toBeAny();
expectTypeOf(updateLivestock).not.toBeAny();
