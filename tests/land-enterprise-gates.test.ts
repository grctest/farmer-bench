import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import {
  createAgronomySystem,
  cropFullyCommittedForField,
  croppingFractionForField,
} from '../src/farmbench/engine/agronomy.ts';
import { clockAtTick } from '../src/farmbench/engine/clock.ts';
import { createRun } from '../src/farmbench/engine/facade.ts';
import {
  advanceLandEnterpriseNight,
  croppingAcresForLandEnterprise,
  enrollLandEnterprise,
  honourLandEnterpriseDuty,
  LAND_ENTERPRISES,
  publishedLandEnterpriseBands,
  terminateLandEnterprise,
} from '../src/farmbench/engine/land-enterprises.ts';
import { postLedgerEntry } from '../src/farmbench/engine/ledger.ts';
import { createCropStand } from '../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { runTick } from '../src/farmbench/engine/tick.ts';
import {
  planHarvestFanout,
  planPlantFanout,
  rejectOversizedCroppingOrder,
  zonesWithinCroppingAcres,
} from '../src/farmbench/engine/zone-fanout.ts';
import {
  createSession,
  invokeTool,
} from '../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';

// @lat: [[unit-root#Top-level tests#land-enterprise-gates]]
const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

const toolDefinitions: Record<string, ReturnType<typeof findTool>> = {
  enroll_land_enterprise: findTool('enroll_land_enterprise'),
  terminate_land_enterprise: findTool('terminate_land_enterprise'),
  honour_land_enterprise_duty: findTool('honour_land_enterprise_duty'),
  get_land_enterprise_status: findTool('get_land_enterprise_status'),
};

function fullyCommittedStand() {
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

describe('T12-03 crop acres scope development, not a blanket multiplier', () => {
  test('croppable acres are the stand acreage basis', () => {
    const field = { acres: 100, enrolledAcres: 40 };
    expect(croppingAcresForLandEnterprise(field)).toBe(60);
    expect(croppingFractionForField(field as never)).toBeCloseTo(0.6, 8);
    expect(
      cropFullyCommittedForField({
        ...field,
        enterpriseUse: 'conservation_easement',
      } as never),
    ).toBe(false);
    expect(
      cropFullyCommittedForField({
        acres: 100,
        enrolledAcres: 100,
        enterpriseUse: 'conservation_easement',
      } as never),
    ).toBe(true);
  });

  test('partial enrollment scales per-field crop development by croppable share', () => {
    const clock = clockAtTick((160 - 1) * 4 + 1);
    const stand = fullyCommittedStand();
    const base = buildStartingState(catalog);
    const fields = base.fields.map((candidate, index) =>
      index === 0 ? { ...candidate, cropStand: stand } : candidate,
    );
    const state = { ...base, clock, fields };
    const plain = runTick(
      state,
      [createAgronomySystem(10)],
      {
        seed: 't12-03',
      },
      undefined,
      { allowPartialSystems: true },
    );
    const partial = runTick(
      {
        ...state,
        fields: fields.map((candidate, index) =>
          index === 0 ? { ...candidate, enrolledAcres: 10 } : candidate,
        ),
      },
      [createAgronomySystem(10)],
      { seed: 't12-03' },
      undefined,
      { allowPartialSystems: true },
    );
    const plainGdd = plain.fields[0]?.cropStand?.gddAccrued ?? 0;
    const partialGdd = partial.fields[0]?.cropStand?.gddAccrued ?? 0;
    expect(plainGdd).toBeGreaterThan(0);
    expect(partialGdd).toBeCloseTo((plainGdd * 30) / 40, 6);
  }, 30_000);

  test('zone fan-out advances only zones inside croppable acres', () => {
    const zones = [
      { id: 'Z-1', acres: 40 },
      { id: 'Z-2', acres: 40 },
      { id: 'Z-3', acres: 40 },
    ];
    expect(
      zonesWithinCroppingAcres(zones, { acres: 120, enrolledAcres: 40 }),
    ).toEqual(['Z-1', 'Z-2']);
    expect(zonesWithinCroppingAcres(zones, { acres: 120 })).toEqual([
      'Z-1',
      'Z-2',
      'Z-3',
    ]);
  });

  test('oversized plant and harvest fan-outs are refused with an enabling tool', () => {
    const zones = [
      { id: 'Z-1', acres: 40 },
      { id: 'Z-2', acres: 40 },
    ];
    const field = { acres: 80, enrolledAcres: 50 };
    const plant = planPlantFanout(zones, ['Z-1', 'Z-2'], {
      cropId: 'corn',
      day: 160,
      yearIndex: 0,
      soilTempC: 20,
      catalogMaxYield: 200,
      croppingAcresField: field,
    });
    expect(plant.every((line) => line.code === 'ACRES_EXCEED_CROPPABLE')).toBe(
      true,
    );
    const harvest = planHarvestFanout(zones, ['Z-1', 'Z-2'], 200, 0, field);
    expect(
      harvest.every((line) => line.code === 'ACRES_EXCEED_CROPPABLE'),
    ).toBe(true);
    const gate = rejectOversizedCroppingOrder(field, 30, 'plant');
    expect(gate.ok).toBe(true);
    expect(gate.croppingAcres).toBe(30);
    expect(rejectOversizedCroppingOrder(field, 31, 'harvest')).toMatchObject({
      ok: false,
      code: 'ACRES_EXCEED_CROPPABLE',
      enablingTool: 'terminate_land_enterprise',
    });
  });
});

describe('T12-03 published payment day with enrollment-time authority', () => {
  test('published bands carry a payment due day and the booking authority', () => {
    for (const band of publishedLandEnterpriseBands()) {
      expect(band.paymentDueDay).toBe(LAND_ENTERPRISES[band.id].paymentDueDay);
      expect(band.paymentAuthority).toBe('enrollment');
    }
  });

  test('enrollment books once with a keyed posting and Night never rebooks', () => {
    const state = buildStartingState(catalog);
    const enrolled = enrollLandEnterprise(
      state,
      FIELD,
      'conservation_easement',
      10,
      state.clock,
    );
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) throw new TypeError('enroll failed');
    expect(enrolled.data.enrollment.paymentDueDay).toBe(
      LAND_ENTERPRISES.conservation_easement.paymentDueDay,
    );
    expect(enrolled.state.finance.cashCents).toBeGreaterThan(
      state.finance.cashCents,
    );
    const onceKey = `land-payment:${enrolled.data.enrollment.id}`;
    expect(
      enrolled.state.ledger.postings.some(
        (posting) => posting.onceKey === onceKey,
      ),
    ).toBe(true);
    const replay = postLedgerEntry(
      enrolled.state.ledger,
      state.clock,
      'replay',
      [
        { accountId: 'gov_payments', direction: 'debit', amountCents: 1 },
        { accountId: 'cash', direction: 'credit', amountCents: 1 },
      ],
      onceKey,
    );
    expect(replay).toBe(enrolled.state.ledger);
    const night = advanceLandEnterpriseNight(enrolled.state, {
      ...state.clock,
      day: enrolled.data.enrollment.paymentDueDay ?? 30,
      phase: 'night',
    });
    expect(night.ledger.postings).toHaveLength(
      enrolled.state.ledger.postings.length,
    );
  });
});

describe('T12-03 land-rights quotes stay labelled advisory in reads', () => {
  test('get_field_status publishes quotes without any ledger posting', async () => {
    const run = await createRun({ seed: 't12-03-land-rights' });
    const session = createSession(run);
    const before = session.run.state.ledger.postings.length;
    const status = await invokeTool(session, 'get_field_status', {
      field_ids: [FIELD],
    });
    expect(status.code).toBe('OK');
    const rows =
      (status.data as { fields?: readonly Record<string, unknown>[] }).fields ??
      [];
    const advisory = rows[0]?.['landRightsAdvisory'] as
      | Record<string, unknown>
      | undefined;
    expect(advisory).toBeDefined();
    if (advisory === undefined) throw new TypeError('no advisory');
    expect(advisory['advisory']).toBe(true);
    expect(advisory['advisoryOnly']).toBe(true);
    expect(advisory['settlementAuthority']).toBe('none');
    expect(advisory['noLedgerPosting']).toBe(true);
    expect(advisory['seedProductionContractQuoteCents']).toBeGreaterThan(0);
    expect(session.run.state.ledger.postings).toHaveLength(before);
  });
});

describe('T12-03 tenure gate, duty codes and acre removal are reachable', () => {
  test('a fresh seed-1 field enrolls without a land buyout', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const status0 = await invokeTool(session, 'get_land_enterprise_status', {});
    expect(status0.code).toBe('OK');
    const eligibility = (
      status0.data as {
        tenureEligibility?: readonly Record<string, unknown>[];
      }
    )['tenureEligibility'];
    expect(eligibility?.[0]?.['tenureEligible']).toBe(true);
    const enrolled = await invokeTool(session, 'enroll_land_enterprise', {
      field_id: FIELD,
      kind: 'conservation_easement',
      acres: 40,
    });
    expect(enrolled.code).toBe('OK');
    expect(session.run.state.fields[0]?.enterpriseUse).toBe(
      'conservation_easement',
    );
  });

  test('duty refusals are registered result codes, never HARNESS_ERROR', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const enrolled = await invokeTool(session, 'enroll_land_enterprise', {
      field_id: FIELD,
      kind: 'conservation_easement',
      acres: 40,
    });
    expect(enrolled.code).toBe('OK');
    const enrollmentId = (
      (enrolled.data as Record<string, unknown>)['enrollment'] as Record<
        string,
        unknown
      >
    )['id'] as string;
    const unknown = await invokeTool(session, 'honour_land_enterprise_duty', {
      enrollment_id: enrollmentId,
      duty_code: 'Not A Duty',
    });
    expect(unknown.code).toBe('UNKNOWN_DUTY');
    expect(unknown.code).not.toBe('HARNESS_ERROR');
    const honoured = await invokeTool(session, 'honour_land_enterprise_duty', {
      enrollment_id: enrollmentId,
      duty_code: 'stewardship',
    });
    expect(honoured.code).toBe('OK');
    const again = await invokeTool(session, 'honour_land_enterprise_duty', {
      enrollment_id: enrollmentId,
      duty_code: 'Easement Stewardship',
    });
    expect(again.code).toBe('ALREADY_RESOLVED');
    const base = buildStartingState(catalog);
    const fresh = enrollLandEnterprise(
      base,
      FIELD,
      'conservation_easement',
      40,
      base.clock,
    );
    if (!fresh.ok) throw new TypeError('enroll failed');
    const late = honourLandEnterpriseDuty(
      fresh.state,
      fresh.data.enrollment.id,
      'Easement Stewardship',
      { yearIndex: 0, day: 121, phase: 'morning', ticks: 480 },
    );
    expect(late.ok).toBe(false);
    if (late.ok) throw new TypeError('overdue duty accepted');
    expect(late.code).toBe('DUTY_OVERDUE');
  });

  test('a partial easement refuses a planting order above the croppable acres', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const enrolled = await invokeTool(session, 'enroll_land_enterprise', {
      field_id: FIELD,
      kind: 'conservation_easement',
      acres: 39,
    });
    expect(enrolled.code).toBe('OK');
    const plant = await invokeTool(session, 'plant_field', {
      fieldId: FIELD,
      cropId: 'corn',
      acres: 40,
      seed_units: 34_000,
      frostOverride: true,
    });
    expect(plant.code).toBe('ACRES_EXCEED_CROPPABLE');
  });

  test('a same-year re-enrol after termination names the cycle guard', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const enrolled = await invokeTool(session, 'enroll_land_enterprise', {
      field_id: FIELD,
      kind: 'conservation_easement',
      acres: 40,
    });
    expect(enrolled.code).toBe('OK');
    const enrollmentId = (
      (enrolled.data as Record<string, unknown>)['enrollment'] as Record<
        string,
        unknown
      >
    )['id'] as string;
    const terminated = await invokeTool(session, 'terminate_land_enterprise', {
      enrollment_id: enrollmentId,
    });
    expect(terminated.code).toBe('OK');
    const again = await invokeTool(session, 'enroll_land_enterprise', {
      field_id: FIELD,
      kind: 'hunting_lease',
      acres: 10,
    });
    expect(again.code).toBe('DUPLICATE_ENROLLMENT');
    expect((again.data as Record<string, unknown>)['enablingTool']).not.toBe(
      'create_lease',
    );
  });

  test('land-enterprise tool schemas declare their required arguments', () => {
    const expected: Record<string, readonly string[]> = {
      enroll_land_enterprise: ['fieldId', 'field_id', 'kind', 'acres'],
      terminate_land_enterprise: ['enrollmentId', 'enrollment_id'],
      honour_land_enterprise_duty: [
        'enrollmentId',
        'enrollment_id',
        'dutyCode',
        'duty_code',
      ],
      get_land_enterprise_status: [],
    };
    for (const [name, keys] of Object.entries(expected)) {
      const definition = toolDefinitions[name];
      expect(definition).toBeDefined();
      const schema = definition?.inputSchema as Record<string, unknown>;
      const properties = schema?.['properties'] as
        | Record<string, unknown>
        | undefined;
      expect(properties).toBeDefined();
      expect(Object.keys(properties ?? {}).sort()).toEqual([...keys].sort());
    }
  });
});

describe('T12-03 expired enrolments name the expiry', () => {
  test('terminate and honour on an expired term return EXPIRED', () => {
    const base = buildStartingState(catalog);
    const fresh = enrollLandEnterprise(
      base,
      FIELD,
      'conservation_easement',
      40,
      base.clock,
    );
    if (!fresh.ok) throw new TypeError('enroll failed');
    const nextYear = { ...base.clock, yearIndex: 1 };
    const terminated = terminateLandEnterprise(
      fresh.state,
      fresh.data.enrollment.id,
      nextYear,
    );
    expect(terminated.ok).toBe(false);
    if (terminated.ok) throw new TypeError('expired termination accepted');
    expect(terminated.code).toBe('EXPIRED');
    const honoured = honourLandEnterpriseDuty(
      fresh.state,
      fresh.data.enrollment.id,
      'Easement Stewardship',
      nextYear,
    );
    expect(honoured.ok).toBe(false);
    if (honoured.ok) throw new TypeError('expired duty accepted');
    expect(honoured.code).toBe('EXPIRED');
  });
});
