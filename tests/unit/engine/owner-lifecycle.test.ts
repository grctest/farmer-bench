/** Owner retirement, illness and death outcomes from Plan 29 batch 6. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { ownerWorkOutcome } from '../../../src/farmbench/engine/labor.ts';
import { createLaborSystem } from '../../../src/farmbench/engine/labor-system.ts';
import {
  advanceOwnerIllnessDay,
  advanceOwnerIllnessNight,
  createOwnerLifecycle,
  isRunOverByOwnerDeath,
  OWNER_LIFECYCLE_BANDS,
  ownerLaborFactor,
  recordOwnerDeath,
  recordOwnerIllness,
  requiredHiredCoverageShare,
  retireOwner,
} from '../../../src/farmbench/engine/owner-lifecycle.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';

const catalog = await loadCatalogBundle();

import {
  createOwnerInjurySeam,
  isOwnerUnavailable,
} from '../../../src/farmbench/engine/wellbeing-system.ts';

// @lat: [[unit-engine#Engine unit tests#owner lifecycle outcomes (Plan 29 batch 6)]]
describe('owner lifecycle outcomes (Plan 29 batch 6)', () => {
  test('retirement removes operator labor without ending the run', () => {
    const active = createOwnerLifecycle();
    expect(active).toEqual({ status: 'active', landlordMode: false });
    expect(ownerLaborFactor(active)).toBe(1);
    const retired = retireOwner({ day: 120, current: active });
    expect(retired.status).toBe('retired');
    expect(retired.landlordMode).toBe(true);
    expect(ownerLaborFactor(retired)).toBe(0);
    expect(requiredHiredCoverageShare(retired)).toBe(1);
    expect(isRunOverByOwnerDeath(retired)).toBe(false);
    expect(ownerWorkOutcome(8, retired)).toMatchObject({
      hoursWorked: 0,
      retired: true,
    });
  });

  test('illness reduces labor 50-100% for 14-90 day episodes', () => {
    expect(OWNER_LIFECYCLE_BANDS.illnessSeverityPct).toEqual({
      min: 50,
      max: 100,
    });
    expect(OWNER_LIFECYCLE_BANDS.illnessEpisodeDays).toEqual({
      min: 14,
      max: 90,
    });
    const ill = recordOwnerIllness({
      severityPct: 75,
      days: 30,
      current: createOwnerLifecycle(),
    });
    expect(ill.status).toBe('ill');
    expect(ownerLaborFactor(ill)).toBeCloseTo(0.25, 10);
    expect(requiredHiredCoverageShare(ill)).toBeCloseTo(0.75, 10);
    expect(isRunOverByOwnerDeath(ill)).toBe(false);
    expect(() =>
      recordOwnerIllness({ severityPct: 40, days: 30, current: ill }),
    ).toThrow(RangeError);
    expect(() =>
      recordOwnerIllness({ severityPct: 80, days: 10, current: ill }),
    ).toThrow(RangeError);
    const recovered = advanceOwnerIllnessDay({
      ...ill,
      illnessDaysRemaining: 1,
    });
    expect(recovered.status).toBe('active');
    expect(ownerLaborFactor(recovered)).toBe(1);
  });

  test('owner death ends the run without inheritance', () => {
    const deceased = recordOwnerDeath({
      day: 200,
      yearIndex: 1,
      current: createOwnerLifecycle(),
    });
    expect(deceased.status).toBe('deceased');
    expect(ownerLaborFactor(deceased)).toBe(0);
    expect(isRunOverByOwnerDeath(deceased)).toBe(true);
    expect(isRunOverByOwnerDeath(undefined)).toBe(false);
    expect(ownerWorkOutcome(8, deceased)).toMatchObject({
      hoursWorked: 0,
      deceased: true,
    });
  });
});

expectTypeOf(retireOwner).not.toBeAny();
expectTypeOf(recordOwnerDeath).not.toBeAny();

// @lat: [[unit-engine#Engine unit tests#owner illness lifecycle]]
describe('owner illness lifecycle', () => {
  test('illness reduces labor and blocks owner bookings', () => {
    const ill = recordOwnerIllness({
      severityPct: 80,
      days: 20,
      current: createOwnerLifecycle(),
    });
    expect(ill.status).toBe('ill');
    expect(ownerLaborFactor(ill)).toBeCloseTo(0.2);
    expect(isOwnerUnavailable(undefined, ill)).toBe(true);
    expect(isOwnerUnavailable(undefined, createOwnerLifecycle())).toBe(false);
    expect(
      isOwnerUnavailable(createOwnerInjurySeam({ unavailable: true }), ill),
    ).toBe(true);
  });

  test('an absent lifecycle seam is left untouched', () => {
    const base = buildStartingState(catalog);
    const { ownerLifecycle: _lifecycle, ...extended } =
      base.extendedSystems ?? {};
    void _lifecycle;
    const state: FarmState = { ...base, extendedSystems: extended };
    expect(state.extendedSystems?.ownerLifecycle).toBeUndefined();
    expect(advanceOwnerIllnessNight(state, state.clock, 'illness-test')).toBe(
      state,
    );
  });

  test('uncaused Night draws never open an illness episode', () => {
    const base = buildStartingState(catalog);
    const nightClock = { ...base.clock, day: 227, phase: 'night' as const };
    let healthy: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        ownerLifecycle: createOwnerLifecycle(),
      },
    };
    for (let day = 227; day <= 320; day += 1) {
      healthy = advanceOwnerIllnessNight(
        healthy,
        { ...nightClock, day },
        'illness-test',
      );
    }
    expect(healthy.extendedSystems?.ownerLifecycle?.status).toBe('active');
    expect(
      healthy.notices.some((notice) => notice.code === 'OWNER_ILLNESS_ONSET'),
    ).toBe(false);
  });

  test('a recorded illness episode resolves at Night', () => {
    const base = buildStartingState(catalog);
    const nightClock = { ...base.clock, day: 227, phase: 'night' as const };
    let ill: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        ownerLifecycle: recordOwnerIllness({
          severityPct: 60,
          days: 14,
          current: createOwnerLifecycle(),
        }),
      },
    };
    expect(ill.extendedSystems?.ownerLifecycle?.status).toBe('ill');
    for (let day = 227; day <= 241; day += 1) {
      ill = advanceOwnerIllnessNight(
        ill,
        { ...nightClock, day },
        'illness-test',
      );
    }
    expect(ill.extendedSystems?.ownerLifecycle?.status).toBe('active');
    expect(
      ill.notices.some((notice) => notice.code === 'OWNER_ILLNESS_RECOVERED'),
    ).toBe(true);
  });

  test('the labor system Night pass ticks a present illness seam', () => {
    const base = buildStartingState(catalog);
    const laborSystem = createLaborSystem();
    let state: FarmState = {
      ...base,
      clock: { ...base.clock, phase: 'night' },
      extendedSystems: {
        ...base.extendedSystems,
        ownerLifecycle: recordOwnerIllness({
          severityPct: 60,
          days: 14,
          current: createOwnerLifecycle(),
        }),
      },
    };
    for (let index = 0; index < 14; index += 1) {
      state = {
        ...state,
        clock: { ...state.clock, phase: 'night' },
      };
      state = runTick(state, [laborSystem], { seed: 'illness-night-pass' });
    }
    expect(state.extendedSystems?.ownerLifecycle?.status).toBe('active');
  });
});

expectTypeOf(advanceOwnerIllnessNight).not.toBeAny();
