/** Foundation seam contracts: worker reliability, hive moves, task kinds, audit trail and soil ceilings. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { RNG_STREAMS, uniform } from '../../../src/farmbench/core/rng.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { FOUNDATION_EFFECT_WHITELISTS } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { soilClassYieldMultiplier } from '../../../src/farmbench/engine/soil.ts';
import {
  QUALITY_GRADES,
  TASK_KINDS,
  VERIFY_CHECK_KINDS,
} from '../../../src/farmbench/engine/state/foundation-seams.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import {
  isTaskKind,
  TASK_KIND_SPECS,
} from '../../../src/farmbench/engine/task-assignments.ts';
import {
  calibrationKindForCheck,
  VERIFY_CHECK_OPERATIONS,
} from '../../../src/farmbench/engine/verification.ts';

const catalog = await loadCatalogBundle();
const streams = RNG_STREAMS as readonly string[];

// @lat: [[unit-engine#Engine unit tests#foundation seam contracts]]
describe('foundation seam contracts', () => {
  test('starting state passes with all new seams absent', () => {
    const state = buildStartingState(catalog);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('soil-class ceiling table values are unchanged by the catalog move', () => {
    expect(soilClassYieldMultiplier('A+')).toBe(1);
    expect(soilClassYieldMultiplier('UNKNOWN_CLASS')).toBe(1);
    expect(soilClassYieldMultiplier('C')).toBeLessThan(
      soilClassYieldMultiplier('A+'),
    );
  });

  test('valid seam values are accepted', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('no starting field');
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('no starting machine');
    const next = {
      ...state,
      fields: [
        {
          ...field,
          weedSeedBankState: [{ speciesId: 'thistle', seedsPerSqM: 12 }],
        },
        ...state.fields.slice(1),
      ],
      machinery: {
        machines: [
          {
            ...machine,
            rockTrap: { engaged: true },
            repairTimeDays: 3,
            repairVendor: 'dealer' as const,
          },
          ...state.machinery.machines.slice(1),
        ],
      },
      inventory: [
        ...state.inventory,
        {
          id: 'L-SEAM',
          productId: 'corn',
          quantity: 10,
          unit: 'bu',
          valueCents: 1000,
          seedLotId: 'LOT-1',
          qualityGrade: 'malt' as const,
        },
      ],
      machineAuctions: [
        {
          id: 'MA-1',
          machineId: machine.machineId,
          status: 'open' as const,
          listedYearIndex: 0,
          listedDay: 1,
        },
      ],
      rationSpecs: [{ rationId: 'R-1', speciesId: 'dairy_cow' }],
      healthEpisodes: [
        {
          id: 'HE-1',
          treatmentGroupId: 'G-1',
          startedYearIndex: 0,
          startedDay: 1,
        },
      ],
      labourReserve: { onCallHead: 2, bondCents: 5000 },
      hiveMovePlans: [{ id: 'HMP-1', distanceKm: 3, nightMove: true }],
    };
    expect(() => assertStateInvariants(next)).not.toThrow();
  });

  test('invalid seam values are rejected', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('no starting field');
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('no starting machine');
    expect(() =>
      assertStateInvariants({
        ...state,
        inventory: [
          ...state.inventory,
          {
            id: 'L-BAD',
            productId: 'corn',
            quantity: 1,
            unit: 'bu',
            valueCents: 100,
            qualityGrade: 'premium' as unknown as 'malt',
          },
        ],
      }),
    ).toThrow(/seam grades/);
    expect(() =>
      assertStateInvariants({
        ...state,
        fields: [
          {
            ...field,
            weedSeedBankState: [
              { speciesId: 'thistle' },
              { speciesId: 'thistle' },
            ],
          },
          ...state.fields.slice(1),
        ],
      }),
    ).toThrow(/foundation seams/);
    expect(() =>
      assertStateInvariants({
        ...state,
        machinery: {
          machines: [
            { ...machine, repairVendor: 'cousin' as unknown as 'yard' },
            ...state.machinery.machines.slice(1),
          ],
        },
      }),
    ).toThrow(/foundation seams/);
    expect(() =>
      assertStateInvariants({
        ...state,
        machineAuctions: [
          {
            id: 'MA-9',
            machineId: machine.machineId,
            status: 'sold' as const,
            listedYearIndex: 0,
            listedDay: 1,
            realisedPriceCents: -5,
          },
        ],
      }),
    ).toThrow(/auction/);
  });

  test('new task kinds are registered with chore specs', () => {
    for (const kind of [
      'spray_guard',
      'harvest_support',
      'fence_patrol',
      'ditch_mowing',
      'lane_culvert_check',
      'water_rounds',
    ] as const) {
      expect(TASK_KINDS).toContain(kind);
      expect(isTaskKind(kind)).toBe(true);
      expect(TASK_KIND_SPECS[kind].baseHours).toBeGreaterThan(0);
    }
  });

  test('new verify kinds are whitelisted with calibration mapping', () => {
    for (const kind of [
      'stand_count',
      'spray_card',
      'feed_audit',
      'bin_probe',
      'calibration_check',
    ] as const) {
      expect(VERIFY_CHECK_KINDS).toContain(kind);
      expect(
        (
          FOUNDATION_EFFECT_WHITELISTS.verifyChecks as readonly string[]
        ).includes(kind),
      ).toBe(true);
    }
    expect(QUALITY_GRADES).toEqual(['standard', 'feed', 'malt', 'food']);
    expect(calibrationKindForCheck('stand_count')).toBe('planter');
    expect(calibrationKindForCheck('spray_card')).toBe('sprayer');
    expect(calibrationKindForCheck('bin_probe')).toBe('combine');
    expect(calibrationKindForCheck('feed_audit')).toBeNull();
    expect(calibrationKindForCheck('calibration_check')).toBeNull();
    expect(VERIFY_CHECK_OPERATIONS.stand_count).toBe('plant');
    expect(VERIFY_CHECK_OPERATIONS.spray_card).toBe('spray');
    expect(VERIFY_CHECK_OPERATIONS.bin_probe).toBe('harvest');
    expect(VERIFY_CHECK_OPERATIONS.feed_audit).toBeUndefined();
  });

  test('one RNG stream per chunk is registered and isolated', () => {
    for (const stream of [
      'soil.compaction',
      'nutrients.spill',
      'weeds.seedbank',
      'machinery.auction',
      'health.treatment',
      'labour.reserve',
    ]) {
      expect(streams).toContain(stream);
    }
    const draw = uniform('seed-1', 'machinery.auction', 1, 'phase', 0);
    expect(draw).toBeGreaterThanOrEqual(0);
    expect(draw).toBeLessThan(1);
    expect(draw).toBe(uniform('seed-1', 'machinery.auction', 1, 'phase', 0));
    expect(draw).not.toBe(
      uniform('seed-1', 'machinery.breakdown', 1, 'phase', 0),
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(FOUNDATION_EFFECT_WHITELISTS).not.toBeAny();
expectTypeOf(QUALITY_GRADES).not.toBeAny();
expectTypeOf(RNG_STREAMS).not.toBeAny();
expectTypeOf(TASK_KINDS).not.toBeAny();
expectTypeOf(TASK_KIND_SPECS).not.toBeAny();
expectTypeOf(VERIFY_CHECK_KINDS).not.toBeAny();
expectTypeOf(VERIFY_CHECK_OPERATIONS).not.toBeAny();
expectTypeOf(assertStateInvariants).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(calibrationKindForCheck).not.toBeAny();
expectTypeOf(isTaskKind).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(soilClassYieldMultiplier).not.toBeAny();
expectTypeOf(uniform).not.toBeAny();
