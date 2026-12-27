/** Day-result outcome coverage beyond work-order/ledger/P&L (M6-05 remainder). */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

/** Morning of day 2 with fabricated previous-day outcomes. */
// @lat: [[unit-runner#Runner unit tests#yesterday outcome coverage]]
describe('yesterday outcome coverage', () => {
  test('due settlements and harvests from the previous day are reported', () => {
    const starting = buildStartingState(catalog);
    const state = {
      ...starting,
      clock: { ...starting.clock, day: 2, phase: 'morning' as const, ticks: 4 },
      obligations: [
        {
          id: 'ob-due',
          kind: 'lease_rent' as const,
          dueDay: 1,
          amountCents: 5000,
        },
        {
          id: 'ob-later',
          kind: 'lease_rent' as const,
          dueDay: 9,
          amountCents: 7000,
        },
      ],
      scheduled: [
        {
          id: 'sched-due',
          dueDay: 1,
          kind: 'delivery',
          amountCents: 1200,
          dueYearIndex: 0,
        },
        {
          id: 'sched-future',
          dueDay: 30,
          kind: 'delivery',
          amountCents: 3400,
          dueYearIndex: 0,
        },
      ],
      harvestLog: [
        {
          cropId: 'corn',
          yearIndex: 0,
          day: 1,
          bushels: 180,
          acres: 40,
          exposureLossBushels: 12,
        },
        { cropId: 'soybean', yearIndex: 0, day: 9, bushels: 60, acres: 20 },
      ],
    };
    const observation = buildObservation(state);
    expect(observation.yesterday).toMatchObject({ yearIndex: 0, day: 1 });
    expect(observation.yesterday?.dueYesterday).toEqual([
      {
        id: 'obligation:ob-due',
        kind: 'lease_rent',
        dueDay: 1,
        amountCents: 5000,
      },
      {
        id: 'scheduled:sched-due',
        kind: 'delivery',
        dueDay: 1,
        amountCents: 1200,
      },
    ]);
    expect(observation.yesterday?.harvestsYesterday).toEqual([
      { cropId: 'corn', bushels: 180, acres: 40, exposureLossBushels: 12 },
    ]);
  });

  test('empty outcome sections stay omitted', () => {
    const starting = buildStartingState(catalog);
    const state = {
      ...starting,
      clock: { ...starting.clock, day: 2, phase: 'morning' as const, ticks: 4 },
    };
    const observation = buildObservation(state);
    expect(observation.yesterday).toBeDefined();
    expect(observation.yesterday).not.toHaveProperty('dueYesterday');
    expect(observation.yesterday).not.toHaveProperty('harvestsYesterday');
    expect(observation.yesterday).not.toHaveProperty('failedWorkOrders');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildObservation).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
