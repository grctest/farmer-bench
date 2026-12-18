/** State invariants. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Engine unit tests#state invariants]]
describe('state invariants', () => {
  test('passing fixture: starting state', () => {
    const state = buildStartingState(catalog);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('violating fixture: bad clock', () => {
    const state = buildStartingState(catalog);
    const bad = { ...state, clock: { ...state.clock, day: 400 } };
    expect(() => assertStateInvariants(bad)).toThrow();
  });

  test('violating fixture: duplicate machine', () => {
    const state = buildStartingState(catalog);
    const bad = {
      ...state,
      machinery: {
        machines: [
          ...state.machinery.machines,
          {
            ...(state.machinery
              .machines[0] as (typeof state.machinery.machines)[number]),
          },
        ],
      },
    };
    expect(() => assertStateInvariants(bad)).toThrow(/duplicate/);
  });

  test('violating fixture: negative cash', () => {
    const state = buildStartingState(catalog);
    const bad = {
      ...state,
      finance: { ...state.finance, cashCents: -1 },
    };
    expect(() => assertStateInvariants(bad)).toThrow();
  });

  test('violating fixture: stored grain exceeds bin capacity', () => {
    const state = buildStartingState(catalog);
    const bad = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'OVER-CAPACITY-GRAIN',
          productId: 'corn',
          quantity: 1_001,
          unit: 'bu',
          valueCents: 100_100,
          storageStructureId: 'grain_bin_hopper',
        },
      ],
    };
    expect(() => assertStateInvariants(bad)).toThrow(
      /grain_bin_hopper exceeds its bu capacity/,
    );
  });

  test('passing fixture: contained spill has valid provenance and timing', () => {
    const state = buildStartingState(catalog);
    const clock = state.clock;
    const fieldId = state.fields[0]?.id;
    if (fieldId === undefined) {
      throw new Error('test state has no fields');
    }
    const valid = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        waste: {
          spills: [
            {
              id: 'SP-0001',
              material: 'pesticide_rinsate',
              quantity: 1.5,
              unit: 'L',
              fieldId,
              recordedAt: clock,
              containedAt: clock,
              reportingThresholdStatus: 'unconfigured' as const,
            },
          ],
        },
      },
    };
    expect(() => assertStateInvariants(valid)).not.toThrow();
  });

  test('violating fixture: spill has invalid quantity or location', () => {
    const state = buildStartingState(catalog);
    const bad = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        waste: {
          spills: [
            {
              id: 'SP-0001',
              material: 'pesticide_rinsate',
              quantity: Number.NaN,
              unit: 'L',
              fieldId: 'missing-field',
              recordedAt: state.clock,
              reportingThresholdStatus: 'unconfigured' as const,
            },
          ],
        },
      },
    };
    expect(() => assertStateInvariants(bad)).toThrow(
      /waste spill record SP-0001 is invalid/,
    );
  });

  test('violating fixture: duplicate supply-shock ids', () => {
    const state = buildStartingState(catalog);
    const record = {
      id: 'SS-DUP',
      shockId: 'shock-fuel-rationing',
      category: 'fuel' as const,
      status: 'expired' as const,
      startedYearIndex: 0,
      startedDay: 1,
      expiresYearIndex: 0,
      expiresDay: 2,
      severity: 0.5,
    };
    const bad = {
      ...state,
      supplyShocks: { records: [record, { ...record }] },
    };
    expect(() => assertStateInvariants(bad)).toThrow(
      /supply-shock record SS-DUP is invalid/,
    );
  });

  test('violating fixture: unbounded extended scalar seams', () => {
    const state = buildStartingState(catalog);
    expect(() =>
      assertStateInvariants({
        ...state,
        forceMajeure: { filed: true, zeroTicks: -1, windowTicks: 2 },
      }),
    ).toThrow(/force majeure/);
    expect(() =>
      assertStateInvariants({ ...state, safety: { incidents: -1 } }),
    ).toThrow(/safety incident/);
    expect(() =>
      assertStateInvariants({ ...state, contractorCapacityPct: 101 }),
    ).toThrow(/contractor capacity/);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(assertStateInvariants).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
