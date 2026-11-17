/** Owner retirement, illness and death outcomes from Plan 29 batch 6. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  advanceOwnerIllnessDay,
  createOwnerLifecycle,
  isRunOverByOwnerDeath,
  ownerLaborFactor,
  OWNER_LIFECYCLE_BANDS,
  recordOwnerDeath,
  recordOwnerIllness,
  requiredHiredCoverageShare,
  retireOwner,
} from '../../../src/farmbench/engine/owner-lifecycle.ts';
import { ownerWorkOutcome } from '../../../src/farmbench/engine/labor.ts';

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
    expect(OWNER_LIFECYCLE_BANDS.illnessSeverityPct).toEqual({ min: 50, max: 100 });
    expect(OWNER_LIFECYCLE_BANDS.illnessEpisodeDays).toEqual({ min: 14, max: 90 });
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
