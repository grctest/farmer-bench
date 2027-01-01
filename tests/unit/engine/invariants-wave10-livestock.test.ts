// @lat: [[unit-engine#Engine unit tests#wave-10 livestock invariants]]
/** Wave 10 invariants: herd milking/wage ordinals and structural herd stamps. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();

function withHerd(patch: Partial<HerdState>): FarmState {
  const state = buildStartingState(catalog);
  const herd = state.livestock[0];
  if (herd === undefined) throw new Error('starting state has no herd');
  return {
    ...state,
    livestock: [{ ...herd, ...patch }, ...state.livestock.slice(1)],
  };
}

function rejects(patch: Record<string, unknown>, pattern: RegExp): void {
  expect(() =>
    assertStateInvariants(withHerd(patch as Partial<HerdState>)),
  ).toThrow(pattern);
}

describe('herd milking day ordinals', () => {
  test('absent, 1 and later day ordinals pass', () => {
    expect(() => assertStateInvariants(withHerd({}))).not.toThrow();
    expect(() =>
      assertStateInvariants(withHerd({ milkingWagePaidOrdinal: 1 })),
    ).not.toThrow();
    expect(() =>
      assertStateInvariants(
        withHerd({ milkingWagePaidOrdinal: 365 * 3 + 200 }),
      ),
    ).not.toThrow();
  });

  test('negative, zero and fractional wage ordinals are rejected', () => {
    for (const value of [-1, 0, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      rejects({ milkingWagePaidOrdinal: value }, /milkingWagePaidOrdinal/);
    }
  });

  test('negative, zero and fractional last-milking ordinals are rejected', () => {
    for (const value of [-1, 0, 2.25, Number.NaN]) {
      rejects({ lastMilkingOrdinal: value }, /lastMilkingOrdinal/);
    }
    expect(() =>
      assertStateInvariants(withHerd({ lastMilkingOrdinal: 7 })),
    ).not.toThrow();
  });
});

describe('herd paddock and dated stamps', () => {
  test('a paired in-range grazing stamp passes', () => {
    expect(() =>
      assertStateInvariants(
        withHerd({ lastGrazeYearIndex: 2, lastGrazeDay: 365 }),
      ),
    ).not.toThrow();
  });

  test('unpaired, negative, fractional and out-of-range grazing stamps fail', () => {
    rejects({ lastGrazeYearIndex: 0 }, /lastGrazeYearIndex\/lastGrazeDay/);
    rejects({ lastGrazeDay: 10 }, /lastGrazeYearIndex\/lastGrazeDay/);
    rejects(
      { lastGrazeYearIndex: -1, lastGrazeDay: 10 },
      /lastGrazeYearIndex\/lastGrazeDay/,
    );
    rejects(
      { lastGrazeYearIndex: 0, lastGrazeDay: 0 },
      /lastGrazeYearIndex\/lastGrazeDay/,
    );
    rejects(
      { lastGrazeYearIndex: 0, lastGrazeDay: 366 },
      /lastGrazeYearIndex\/lastGrazeDay/,
    );
    rejects(
      { lastGrazeYearIndex: 0.5, lastGrazeDay: 10 },
      /lastGrazeYearIndex\/lastGrazeDay/,
    );
  });

  test('unpaired farrowing, TMR and milk stamps fail', () => {
    rejects({ lastFarrowingYearIndex: 1 }, /dated stamps/);
    rejects({ lastFarrowingDay: 1 }, /dated stamps/);
    rejects({ fedTMRUntilYear: 1 }, /dated stamps/);
    rejects({ fedTMRUntilDay: 32 }, /dated stamps/);
    rejects({ lastMilkYear: 1 }, /dated stamps/);
    rejects({ lastMilkDay: 0 }, /dated stamps/);
    rejects({ woolLastShearYearIndex: -1 }, /dated stamps/);
  });
});

describe('herd structural seam bounds', () => {
  test('milking counters and tank seams reject impossible values', () => {
    rejects(
      { milkingsPerDay: 4 as HerdState['milkingsPerDay'] },
      /milking state/,
    );
    rejects({ missedMilkings: -1 }, /milking state/);
    rejects({ milkingsToday: 1.5 }, /milking state/);
    rejects({ milkingQueued: 'yes' as unknown as boolean }, /milking state/);
    rejects({ bulkTankUsedL: Number.NaN }, /milking state/);
    rejects({ tankTempC: Number.NaN }, /milking state/);
    rejects({ lactationDay: -1 }, /milking state/);
    rejects({ scc: -1 }, /milking state/);
    rejects({ mastitis: 1.5 }, /milking state/);
    rejects(
      { antibioticScreenPositive: 'yes' as unknown as boolean },
      /milking state/,
    );
    rejects({ milkHoldUntilTick: -1 }, /milking state/);
    rejects({ milkingParlorMachineId: '  ' }, /milking state/);
    rejects({ tankMachineId: '' }, /milking state/);
  });

  test('flags, histories and records reject malformed shapes', () => {
    rejects({ housing: 'barn' as HerdState['housing'] }, /housing\/working/);
    rejects({ workingAnimal: 'yes' as unknown as boolean }, /housing\/working/);
    rejects(
      {
        yardSiting: {
          secured: true,
          sheltered: true,
        } as unknown as HerdState['yardSiting'],
      },
      /yard siting/,
    );
    rejects({ conditionScoreHistory: [3, 6] }, /condition history/);
    rejects(
      { conditionScoreHistory: Array.from({ length: 15 }, () => 3) },
      /condition history/,
    );
    rejects({ copperDoseStamps: ['a', 'a'] }, /copper dose stamps/);
    rejects({ copperDoseStamps: [' '] }, /copper dose stamps/);
    rejects(
      { copperDoseStamps: Array.from({ length: 17 }, (_, i) => `k${i}`) },
      /copper dose stamps/,
    );
    rejects({ productUnitsByProductId: { milk: -1 } }, /product buckets/);
    rejects({ productUnitsByProductId: { '': 1 } }, /product buckets/);
    rejects({ litterAccumulator: 1.5 }, /scalar seam/);
    rejects({ ventilationAirflowHours: -1 }, /scalar seam/);
    rejects({ newbornHead: 1.5 }, /scalar seam/);
    rejects({ avgWeightKg: 5_001 }, /scalar seam/);
    rejects({ daysSinceBirth: -1 }, /scalar seam/);
    rejects({ ageDays: Number.NaN }, /scalar seam/);
    rejects({ sireId: ' ' }, /scalar seam/);
    rejects({ damId: '' }, /scalar seam/);
    rejects(
      {
        sireGrowthProjection: {
          multiplier: Number.NaN,
          daysToMarket: 10,
          valueCents: 100,
        },
      },
      /growth projection/,
    );
  });
});

describe('unbound herd species housing cap', () => {
  const caps = [
    ['layer', 1500],
    ['dairy_cow', 40],
    ['beef_cow_calf', 40],
    ['swine', 100],
    ['guardian_dog', 4],
  ] as const;

  function unboundState(speciesId: string, head: number): FarmState {
    const state = buildStartingState(catalog);
    const herd = state.livestock[0];
    if (herd === undefined) throw new Error('starting state has no herd');
    const { housingId: _housingId, facilityId: _facilityId, ...rest } = herd;
    return {
      ...state,
      livestock: [{ ...rest, speciesId, head }, ...state.livestock.slice(1)],
    };
  }

  test('an unbound herd above the species cap is rejected', () => {
    for (const [speciesId, cap] of caps) {
      expect(() =>
        assertStateInvariants(unboundState(speciesId, cap + 1)),
      ).toThrow(/exceeds species housing cap/);
      expect(() =>
        assertStateInvariants(unboundState(speciesId, cap)),
      ).not.toThrow();
    }
  });

  test('a bound housing with more capacity allows head above the species cap', () => {
    const state = buildStartingState(catalog);
    const herd = state.livestock[0];
    if (herd === undefined) throw new Error('starting state has no herd');
    const bounded: FarmState = {
      ...state,
      livestock: [
        { ...herd, speciesId: 'dairy_cow', head: 300, housingId: 'HSG-BIG' },
        ...state.livestock.slice(1),
      ],
      housings: [
        {
          id: 'HSG-BIG',
          kind: 'confinement',
          capacityHead: 300,
          condition: 80,
        },
      ],
    };
    expect(() => assertStateInvariants(bounded)).not.toThrow();
  });
});
