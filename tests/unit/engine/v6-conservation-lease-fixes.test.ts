/** Conservation-lease v6 regressions: CF-01..CF-09. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  advanceLandEnterpriseNight,
  enrollLandEnterprise,
  landEnterpriseStatusView,
  publishedLandEnterpriseBands,
  terminateLandEnterprise,
} from '../../../src/farmbench/engine/land-enterprises.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { createHarvestWorkOrder } from '../../../src/farmbench/tools/registry-work-order-harvest.ts';
import { createPlantingWorkOrder } from '../../../src/farmbench/tools/registry-work-order-planting.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

function base(): FarmState {
  return buildStartingState(catalog);
}

function fieldOf(state: FarmState, id = FIELD): FarmState['fields'][number] {
  const field = state.fields.find((candidate) => candidate.id === id);
  if (field === undefined) throw new TypeError(`missing field ${id}`);
  return field;
}

function matureStand() {
  return createCropStand({
    cropId: 'corn',
    baseTempC: 10,
    upperTempC: 30,
    gddTarget: 1_000,
    plantingDay: 160,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 200,
    yieldUnit: 'bu',
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 500,
      harvestCostCentsPerUnit: 100,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });
}

describe('CF-01 partial-acre conservation enrollment stops cropping', () => {
  test('a partially enrolled field cannot be planted at full acreage', () => {
    const state = base();
    const field = fieldOf(state);
    const enrolled = enrollLandEnterprise(
      state,
      FIELD,
      'conservation_easement',
      Math.min(10, field.acres - 1),
      state.clock,
    );
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) throw new TypeError('enroll failed');
    const planted = createPlantingWorkOrder(
      enrolled.state,
      { fieldId: FIELD, crop: 'corn' },
      { catalog },
    );
    expect(planted.code).toBe('ACRES_EXCEED_CROPPABLE');
    expect(planted.data).toMatchObject({
      enablingTool: 'terminate_land_enterprise',
    });
  });

  test('the status view reports the croppable remainder', () => {
    const state = base();
    const field = fieldOf(state);
    const enrolled = enrollLandEnterprise(
      state,
      FIELD,
      'conservation_easement',
      Math.min(10, field.acres - 1),
      state.clock,
    );
    if (!enrolled.ok) throw new TypeError('enroll failed');
    const row = landEnterpriseStatusView(enrolled.state)
      .enrolledAcresByField[0];
    expect(row?.croppableAcres).toBe(field.acres - 10);
  });
});

describe('CF-02 early-exit clawback prorates by days served', () => {
  test('enroll and terminate on day 1 returns almost the whole payment', () => {
    const state = base();
    const before = state.finance.cashCents;
    const enrolled = enrollLandEnterprise(
      state,
      FIELD,
      'conservation_easement',
      10,
      state.clock,
    );
    if (!enrolled.ok) throw new TypeError('enroll failed');
    const payment = enrolled.data.amountCents;
    const ended = terminateLandEnterprise(
      enrolled.state,
      enrolled.data.enrollment.id,
      enrolled.state.clock,
    );
    if (!ended.ok) throw new TypeError('terminate failed');
    expect(payment).toBeGreaterThan(0);
    // The retained share is the single served day, not the flat 20% fee.
    expect(ended.state.finance.cashCents - before).toBeLessThanOrEqual(
      Math.ceil(payment / 365) + 1,
    );
    expect(ended.state.finance.cashCents - before).toBeGreaterThanOrEqual(0);
  });

  test('a full season kept then terminated only pays the minimum fee', () => {
    const state = base();
    const enrolled = enrollLandEnterprise(
      state,
      FIELD,
      'conservation_easement',
      10,
      state.clock,
    );
    if (!enrolled.ok) throw new TypeError('enroll failed');
    const payment = enrolled.data.amountCents;
    const ended = terminateLandEnterprise(
      enrolled.state,
      enrolled.data.enrollment.id,
      { ...enrolled.state.clock, day: 365 },
    );
    if (!ended.ok) throw new TypeError('terminate failed');
    expect(-ended.data.amountCents).toBe(Math.round(payment * 0.2));
  });
});

describe('CF-03 enrollment refusals name the resolving tool', () => {
  test('a duplicate enrollment points at status, not create_lease', async () => {
    const run = await createRun({ seed: 'cf03-duplicate' });
    const session = createSession(run);
    const field = fieldOf(session.run.state);
    const first = await invokeTool(session, 'enroll_land_enterprise', {
      fieldId: FIELD,
      kind: 'conservation_easement',
      acres: field.acres,
    });
    expect(first.code).toBe('OK');
    const second = await invokeTool(session, 'enroll_land_enterprise', {
      fieldId: FIELD,
      kind: 'conservation_easement',
      acres: field.acres,
    });
    expect(second.code).toBe('DUPLICATE_ENROLLMENT');
    expect(second.data).toMatchObject({
      enablingTool: 'get_land_enterprise_status',
    });
  });
});

describe('CF-04 a day-365 duty still breaches', () => {
  test('a late enrollment duty is evaluated before the expiry sweep', () => {
    const state = base();
    const late = { ...state.clock, day: 250 };
    const enrolled = enrollLandEnterprise(
      state,
      FIELD,
      'conservation_easement',
      10,
      late,
    );
    if (!enrolled.ok) throw new TypeError('enroll failed');
    expect(enrolled.data.enrollment.duties[0]?.dueDay).toBe(365);
    const lastNight = advanceLandEnterpriseNight(enrolled.state, {
      ...state.clock,
      day: 365,
      phase: 'night',
    });
    expect(
      lastNight.notices.some(
        (notice) => notice.code === 'LAND_ENTERPRISE_BREACH',
      ),
    ).toBe(false);
    const rolloverNight = advanceLandEnterpriseNight(lastNight, {
      ...state.clock,
      yearIndex: 1,
      day: 1,
      phase: 'night',
    });
    expect(
      rolloverNight.notices.some(
        (notice) => notice.code === 'LAND_ENTERPRISE_BREACH',
      ),
    ).toBe(true);
    expect(
      rolloverNight.extendedSystems?.landEnterprises?.enrollments ?? [],
    ).toHaveLength(0);
  });
});

describe('CF-05 enrollment and harvest respect a standing crop', () => {
  test('a conservation easement refuses a field with a standing crop', () => {
    const state = base();
    const fields = state.fields.map((field) =>
      field.id === FIELD ? { ...field, cropStand: matureStand() } : field,
    );
    const result = enrollLandEnterprise(
      { ...state, fields },
      FIELD,
      'conservation_easement',
      10,
      state.clock,
    );
    expect(result).toEqual({
      ok: false,
      code: 'FIELD_CROP_IN_PROGRESS',
    });
  });

  test('a hunting lease is still allowed over a standing crop', () => {
    const state = base();
    const fields = state.fields.map((field) =>
      field.id === FIELD ? { ...field, cropStand: matureStand() } : field,
    );
    const result = enrollLandEnterprise(
      { ...state, fields },
      FIELD,
      'hunting_lease',
      10,
      state.clock,
    );
    expect(result.ok).toBe(true);
  });

  test('harvest is refused on an enterprise-use field', () => {
    const state = base();
    const field = fieldOf(state);
    const enrolled = enrollLandEnterprise(
      state,
      FIELD,
      'conservation_easement',
      field.acres,
      state.clock,
    );
    if (!enrolled.ok) throw new TypeError('enroll failed');
    const harvest = createHarvestWorkOrder(enrolled.state, {
      fieldId: FIELD,
    });
    expect(harvest.code).toBe('PRECONDITION_FAILED');
    expect(harvest.data).toMatchObject({
      enablingTool: 'terminate_land_enterprise',
    });
  });
});

describe('CF-06 payment due day is explicitly advisory', () => {
  test('published bands and enrollments flag the due day as advisory', () => {
    for (const band of publishedLandEnterpriseBands()) {
      expect(band.paymentDueDayAdvisory).toBe(true);
      expect(band.paymentAuthority).toBe('enrollment');
    }
    const state = base();
    const enrolled = enrollLandEnterprise(
      state,
      FIELD,
      'hunting_lease',
      10,
      state.clock,
    );
    if (!enrolled.ok) throw new TypeError('enroll failed');
    expect(enrolled.data.enrollment.paymentDueDayAdvisory).toBe(true);
  });
});

describe('CF-07 breach notice points at a resolving tool', () => {
  test('LAND_ENTERPRISE_BREACH names status, not enrollment', () => {
    expect(noticeEnablingTool('LAND_ENTERPRISE_BREACH')).toBe(
      'get_land_enterprise_status',
    );
  });
});

describe('CF-08 sub-cent acreage is rejected before booking', () => {
  test('0.001 acres fails validation with no ledger posting', () => {
    const state = base();
    const postingsBefore = state.ledger.postings.length;
    const result = enrollLandEnterprise(
      state,
      FIELD,
      'hunting_lease',
      0.001,
      state.clock,
    );
    expect(result).toEqual({ ok: false, code: 'VALIDATION_ERROR' });
    expect(state.ledger.postings.length).toBe(postingsBefore);
  });

  test('0.01 acres enrolls cleanly', () => {
    const state = base();
    const result = enrollLandEnterprise(
      state,
      FIELD,
      'hunting_lease',
      0.01,
      state.clock,
    );
    expect(result.ok).toBe(true);
  });
});
