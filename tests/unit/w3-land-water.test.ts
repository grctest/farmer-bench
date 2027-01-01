/** W3 land/water additive helpers: conservation status, drainage, water reads, MMP, leases. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  enrollLandEnterprise,
  LAND_ENTERPRISE_NAV_HAIRCUT_KEY,
  landEnterpriseClawbackPreviewCents,
  landEnterpriseNavBucket,
  landEnterpriseOpportunityRelevance,
  landEnterpriseStatusView,
} from '../../src/farmbench/engine/land-enterprises.ts';
import {
  createLeaseAgreement,
  expireRentRenegotiationsForState,
  leaseSettlementForAgreement,
} from '../../src/farmbench/engine/lease-engine.ts';
import {
  manureFacilityRegistrationCostCents,
  mmpCadenceView,
  mmpOverduePenaltyCents,
  registerManureFacility,
} from '../../src/farmbench/engine/manure-storage.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  DEFAULT_TILE_SYSTEM,
  drainageNightEffects,
  type FieldDrainage,
  installTile,
} from '../../src/farmbench/engine/tile-drainage.ts';
import {
  cropDayOrdinal,
  fieldWaterBudgetView,
  frostGuardActiveOn,
} from '../../src/farmbench/engine/water-rights.ts';

// @lat: [[unit#Unit test suite#w3-land-water]]
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

describe('CL-01/CL-04/CL-06/CL-07 land enterprises', () => {
  test('status view publishes bands, valid kinds and a clawback preview', () => {
    const state = base();
    const view = landEnterpriseStatusView(state);
    expect(view.bands.map((band) => band.id)).toEqual([
      'conservation_easement',
      'hunting_lease',
    ]);
    expect(view.validKinds).toEqual(view.bands.map((band) => band.id));
    expect(view.alerts.length).toBeGreaterThanOrEqual(0);

    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const enrolled = enrollLandEnterprise(
      state,
      field.id,
      'conservation_easement',
      Math.min(4, field.acres),
      state.clock,
    );
    if (!enrolled.ok) throw new Error(enrolled.code);
    const preview = landEnterpriseStatusView(enrolled.state);
    const enrollmentId = preview.enrollments[0]?.id;
    if (enrollmentId === undefined) throw new Error('missing enrollment');
    expect(preview.clawbackPreviews[0]?.enrollmentId).toBe(enrollmentId);
    const clawbackCents = preview.clawbackPreviews[0]?.clawbackCents;
    if (clawbackCents === undefined) throw new Error('missing preview');
    expect(clawbackCents).toBe(
      Math.round(enrolled.data.enrollment.annualPaymentCents * (1 - 1 / 365)),
    );
    expect(
      landEnterpriseClawbackPreviewCents(enrolled.state, enrollmentId),
    ).toBe(clawbackCents);
  });

  test('NAV bucket exposes a haircut key and the contract value', () => {
    const state = base();
    expect(landEnterpriseNavBucket(state)).toEqual({
      key: LAND_ENTERPRISE_NAV_HAIRCUT_KEY,
      valueCents: 0,
    });
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const enrolled = enrollLandEnterprise(
      state,
      field.id,
      'hunting_lease',
      Math.min(4, field.acres),
      state.clock,
    );
    if (!enrolled.ok) throw new Error(enrolled.code);
    expect(landEnterpriseNavBucket(enrolled.state).valueCents).toBe(
      enrolled.data.enrollment.annualPaymentCents,
    );
  });

  test('opportunity relevance is nonzero before any enrollment', () => {
    const state = base();
    expect(landEnterpriseOpportunityRelevance(state)).toBeGreaterThan(0);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const enrolled = enrollLandEnterprise(
      state,
      field.id,
      'conservation_easement',
      Math.min(4, field.acres),
      state.clock,
    );
    if (!enrolled.ok) throw new Error(enrolled.code);
    expect(landEnterpriseOpportunityRelevance(enrolled.state)).toBe(25);
  });
});

describe('D-05 drainage pure helpers', () => {
  function field(tileInstalled: boolean): FieldDrainage {
    const baseField: FieldDrainage = {
      acres: 20,
      tileInstalled: false,
      tile: null,
      wetSpotFraction: 0.3,
      waterwayFraction: 0.1,
    };
    return tileInstalled
      ? installTile(baseField, DEFAULT_TILE_SYSTEM)
      : baseField;
  }

  const nightInput = {
    waterMm: 60,
    fieldCapacityMm: 30,
    runoffMm: 20,
    infiltrationMmPerDay: 10,
    rainMm: 25,
    yardRunoffTowardDitch: true,
    contained: false,
  } as const;

  test('night effects combine drainage, ponding, maintenance, decay and runoff', () => {
    const tiled = drainageNightEffects(field(true), nightInput);
    expect(tiled.drainedMm).toBeGreaterThan(0);
    expect(tiled.pondDepthMm).toBeGreaterThanOrEqual(0);
    expect(tiled.trafficabilityGain).toBeGreaterThan(0);
    expect(tiled.annualMaintenanceCents).toBe(
      tiled.tileAnnualMaintenanceCents + tiled.waterwayAnnualMaintenanceCents,
    );
    expect(tiled.yardRunoff.routedToDitch).toBe(true);
    expect(tiled.decayed.tileCondition).toBeLessThan(1);

    const undrained = drainageNightEffects(field(false), nightInput);
    expect(undrained.drainedMm).toBe(0);
    expect(undrained.trafficabilityGain).toBe(0);
    expect(undrained.tileAnnualMaintenanceCents).toBe(0);
    expect(undrained.yardRunoff.routedToDitch).toBe(true);

    const contained = drainageNightEffects(field(true), {
      ...nightInput,
      contained: true,
    });
    expect(contained.yardRunoff.routedToDitch).toBe(false);
  });
});

describe('IW-06 water reads and LE-14 frost ordinal', () => {
  test('field water budget exposes rights, cap, use and advice', () => {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const withWater: FarmState = {
      ...state,
      water: {
        ...state.water,
        rights: [
          {
            id: `WR-${field.id}`,
            sourceType: 'well',
            acres: field.acres,
            annualLimitMl: 25,
            usedMl: 5,
          },
        ],
        wells: [
          {
            id: `WELL-${field.id}`,
            waterRightId: `WR-${field.id}`,
            capacityLpm: 3_000,
          },
        ],
        irrigationEvents: [
          {
            id: 'IRR-W3',
            fieldId: field.id,
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
            volumeMl: 1,
            energyKwh: 2,
            costCents: 30,
          },
        ],
      },
    };
    const view = fieldWaterBudgetView(withWater, field);
    expect(view.rightsMl).toBe(25);
    expect(view.usedMl).toBe(5);
    expect(view.remainingMl).toBe(20);
    expect(view.wellCapacityLpm).toBe(3_000);
    expect(view.lastIrrigationDay).toBe(state.clock.day);
    expect(view.windowAdvice.weight).toBeGreaterThan(0);
  });

  test('canonical frost predicate matches the same crop-year night only', () => {
    expect(cropDayOrdinal(2, 100)).toBe(2 * 365 + 100);
    const guard = cropDayOrdinal(2, 100);
    expect(frostGuardActiveOn(guard, 2, 100)).toBe(true);
    expect(frostGuardActiveOn(guard, 2, 101)).toBe(false);
    expect(frostGuardActiveOn(guard - 1, 2, 100)).toBe(false);
    expect(frostGuardActiveOn(undefined, 2, 100)).toBe(false);
  });
});

describe('MMP F3/F6/F9 facility pricing and live cadence', () => {
  test('facility registration is priced by kind and capacity', () => {
    expect(manureFacilityRegistrationCostCents('pit', 1_000)).toBe(1_200);
    expect(manureFacilityRegistrationCostCents('stockpile', 1_000)).toBe(400);
    const state = base();
    const result = registerManureFacility(state, 'FAC-W3', 'pit', 1_000);
    if (!result.ok) throw new Error(result.code);
    expect(result.data.costCents).toBe(1_200);
    expect(result.state.finance.cashCents).toBe(
      state.finance.cashCents - 1_200,
    );
  });

  test('cadence derives due years and overdue penalties from stored plan state', () => {
    const state = base();
    const filedAt = {
      yearIndex: 0,
      day: 50,
      phase: 'morning' as const,
      ticks: 0,
    };
    const planned: FarmState = {
      ...state,
      clock: { ...state.clock, yearIndex: 2, day: 70, phase: 'night' },
      extendedSystems: {
        ...state.extendedSystems,
        compliance: {
          filings: state.extendedSystems?.compliance?.filings ?? 0,
          ...(state.extendedSystems?.compliance ?? {}),
          manureManagementPlan: {
            initialFiledAt: filedAt,
            initialFeePaid: true,
            anniversaryMonth: 3,
            anniversaryDayOfCropYear: 60,
            filings: [
              {
                id: 'MMP-W3',
                kind: 'initial',
                filedAt,
                coveredCropYearIndices: [0],
                animalUnitCapacity: 600,
                facilityInstanceIds: [],
                manureApplicationRecordIds: [],
                feeCents: 9_000,
                recordsRetainedThroughYearIndex: 5,
                submissionStatus: 'simulation_recorded_unverified',
              },
            ],
          },
        },
      },
    };
    const view = mmpCadenceView(planned);
    expect(view.planFiled).toBe(true);
    expect(view.unpaidDueYears).toEqual([1, 2]);
    expect(view.overdueYears).toEqual([1]);
    expect(view.annualUpdateOverdue).toBe(true);
    expect(view.overduePenaltyCents).toBeGreaterThan(0);
    expect(mmpOverduePenaltyCents(planned)).toBe(view.overduePenaltyCents);

    const marked: FarmState = {
      ...planned,
      programsState: {
        applications: [
          ...(planned.programsState?.applications ?? []),
          'mmp_penalized:1',
        ],
        funds: { ...(planned.programsState?.funds ?? {}) },
      },
    };
    expect(mmpCadenceView(marked).overdueYears).not.toContain(1);
  });
});

describe('F13/F14 lease helpers', () => {
  test('agreement settlement uses the shared flex and crop-share paths', () => {
    const flex = createLeaseAgreement({
      leaseId: 'W3-FLEX',
      acres: 100,
      annualRentCentsPerAcre: 1_000,
      structure: 'flex',
    });
    const flexSettlement = leaseSettlementForAgreement(flex, {
      commodityCycleIndex: 1.2,
      flexSharePct: 50,
    });
    expect(flexSettlement.landlordCents).toBeGreaterThan(flex.annualRentCents);

    const cropShare = createLeaseAgreement({
      leaseId: 'W3-CROP',
      acres: 100,
      annualRentCentsPerAcre: 1_000,
      structure: 'crop_share',
    });
    expect(
      leaseSettlementForAgreement(cropShare, {
        grainRevenueCents: 100_000,
        landlordSharePct: 0.5,
        inputCostCents: 20_000,
        landlordInputSharePct: 0.5,
      }),
    ).toEqual({ landlordCents: 40_000, tenantCents: 40_000 });
  });

  test('pending renegotiations expire after the published decision window', () => {
    const state = base();
    const request = {
      id: 'W3-RENEG',
      leaseId: 'W3-FLEX',
      requestedYearIndex: 0,
      requestedDay: 1,
      currentRentCents: 1_000,
      proposedRentCents: 1_100,
      status: 'pending' as const,
    };
    const withRequest: FarmState = {
      ...state,
      landAuctions: {
        ...state.landAuctions,
        renegotiations: [request],
      },
    };
    const open = expireRentRenegotiationsForState(withRequest, {
      ...state.clock,
      yearIndex: 0,
      day: 5,
    });
    expect(open.landAuctions?.renegotiations?.[0]?.status).toBe('pending');
    const expired = expireRentRenegotiationsForState(withRequest, {
      ...state.clock,
      yearIndex: 0,
      day: 15,
    });
    expect(expired.landAuctions?.renegotiations?.[0]?.status).toBe('expired');
  });
});
