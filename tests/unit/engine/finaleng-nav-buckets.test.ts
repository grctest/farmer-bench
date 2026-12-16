/** Final engine acceptance: NAV carries registered structure and filing seams. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  computeDetailedNav,
  reconcileNavBreakdown,
} from '../../../src/farmbench/engine/scoring.ts';
import {
  bounded,
  complianceLiabilityNavValueCents,
  infrastructureAssetNavValueCents,
  manureFacilityNavValueCents,
} from '../../../src/farmbench/engine/scoring-nav-helpers.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#finaleng audit-fix acceptance]]
const catalog = await loadCatalogBundle();

function seamState(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    clock: { ...base.clock, yearIndex: 0, day: 100, ticks: 396 },
    extendedSystems: {
      ...base.extendedSystems,
      manureStorage: {
        facilities: [
          {
            id: 'MF-1',
            kind: 'pit',
            capacityKg: 10_000,
            levelKg: 1_000,
            conditionPct: 80,
          },
        ],
        windrows: [],
        hauls: [],
      },
      compliance: {
        ...(base.extendedSystems?.compliance ?? { filings: 0 }),
        manureManagementPlan: {
          initialFeePaid: true,
          anniversaryMonth: null,
          initialFiledAt: {
            yearIndex: 0,
            day: 1,
            phase: 'morning',
            ticks: 0,
          },
          filings: [
            {
              id: 'MMP-1',
              kind: 'initial',
              filedAt: { yearIndex: 0, day: 1, phase: 'morning', ticks: 0 },
              coveredCropYearIndices: [0],
              animalUnitCapacity: 1_000,
              facilityInstanceIds: [],
              manureApplicationRecordIds: [],
              feeCents: 50_000,
              recordsRetainedThroughYearIndex: 5,
              submissionStatus: 'simulation_recorded_unverified',
            },
          ],
        },
      },
    },
  } as FarmState;
}

describe('finaleng NAV buckets', () => {
  test('registered facilities and retained filings enter the detailed NAV', () => {
    const state = seamState();
    expect(manureFacilityNavValueCents(state)).toBe(9_600);
    expect(complianceLiabilityNavValueCents(state)).toBe(50_000);
    const nav = computeDetailedNav(state);
    expect(nav.manureFacilityNavCents).toBe(9_600);
    expect(nav.complianceLiabilityNavCents).toBe(50_000);
    expect(reconcileNavBreakdown(nav).balanced).toBe(true);
  });

  test('retention expiry drops the liability but keeps the facility value', () => {
    const state = seamState();
    const expired = computeDetailedNav({
      ...state,
      clock: { ...state.clock, yearIndex: 6 },
    });
    expect(expired.complianceLiabilityNavCents).toBe(0);
    expect(expired.manureFacilityNavCents).toBe(9_600);
  });

  test('absent seams contribute nothing to either bucket', () => {
    const nav = computeDetailedNav(buildStartingState(catalog));
    expect(nav.manureFacilityNavCents).toBe(0);
    expect(nav.complianceLiabilityNavCents).toBe(0);
  });

  test('helpers bound malformed persisted values without inventing value', () => {
    expect(bounded(150, 0, 100, 100)).toBe(100);
    expect(bounded(-10, 0, 100, 100)).toBe(0);
    expect(bounded(Number.NaN, 0, 100, 100)).toBe(100);
    const state = buildStartingState(catalog);
    expect(Number.isFinite(infrastructureAssetNavValueCents(state))).toBe(true);
    expect(manureFacilityNavValueCents(state)).toBe(0);
    expect(complianceLiabilityNavValueCents(state)).toBe(0);
  });
});
