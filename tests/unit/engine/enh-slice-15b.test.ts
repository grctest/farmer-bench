/**
 * Batch slice 15 round 2: ecosystem measurement-uncertainty floor and record
 * identity, land-enterprise sweep ordering and payment proration, and the
 * agritourism liability-coverage gate.
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  ecosystemEnrollmentRecordForSeason,
  ecosystemFieldPracticeEligible,
  verifyEcosystemCreditsForYear,
  verifyEcosystemCreditsFromState,
} from '../../../src/farmbench/engine/ecosystem-markets.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  enrollLandEnterprise,
  LAND_ENTERPRISES,
} from '../../../src/farmbench/engine/land-enterprises.ts';
import { encodeNonCropPolicy } from '../../../src/farmbench/engine/non-crop-insurance.ts';
import {
  AGRITOURISM_LIABILITY_CENTS_PER_HEAD,
  nonCropCoverageForAgritourism,
} from '../../../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-15b]]
const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

function ecosystemProgram(id: string) {
  const found = catalog.ecosystemMarkets?.programs.find(
    (candidate) => candidate.id === id,
  );
  if (found === undefined) throw new TypeError(`missing ${id}`);
  return found;
}

function fieldAcres(state: FarmState): number {
  return state.fields.find((field) => field.id === FIELD)?.acres ?? 0;
}

describe('ecosystem measurement uncertainty', () => {
  const program = ecosystemProgram('eco-biodiversity');
  const evidence = {
    fieldId: FIELD,
    loggedActions: ['plant', 'terminate'],
    practice: 'habitat_strip',
  };
  const record = ecosystemEnrollmentRecordForSeason({
    id: 'ECO-UNC',
    program,
    fieldId: FIELD,
    cropId: 'corn',
    practice: 'habitat_strip',
    acres: 10,
    yearIndex: 0,
    day: 1,
    measurementUncertaintyPct: 0,
  });

  test('a remote-sensing advisory raises a caller zero to the floor', () => {
    const advisory = verifyEcosystemCreditsForYear({
      record,
      program,
      yearIndex: 0,
      day: 100,
      practiceVerified: true,
      evidence,
    });
    expect(advisory.measurementAdvisory).toBe(true);
    expect(advisory.measurementUncertaintyPct).toBe(5);
  });

  test('a higher caller uncertainty still lowers the credits', () => {
    const floor = verifyEcosystemCreditsForYear({
      record,
      program,
      yearIndex: 0,
      day: 100,
      practiceVerified: true,
      evidence,
    });
    const higher = verifyEcosystemCreditsForYear({
      record,
      program,
      yearIndex: 0,
      day: 100,
      practiceVerified: true,
      evidence,
      measurementUncertaintyPct: 20,
    });
    expect(higher.measurementUncertaintyPct).toBe(20);
    expect(higher.creditsIssued).toBeLessThan(floor.creditsIssued ?? 0);
  });

  test('a remote-sensing claim needs fresh imagery and a third-party inspection', () => {
    const base = buildStartingState(catalog);
    const bare = ecosystemEnrollmentRecordForSeason({
      id: 'ECO-UNC-BARE',
      program,
      fieldId: FIELD,
      cropId: 'corn',
      practice: 'habitat_strip',
      acres: 10,
      yearIndex: 0,
      day: 1,
    });
    const workOrder = {
      id: 'WO-TPV',
      operation: 'verify_field',
      fieldId: FIELD,
      acres: 10,
      machineId: null,
      operatorId: null,
      priority: 1,
      createdTick: base.clock.ticks,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 10,
      startedTick: base.clock.ticks,
      lastProgressTick: base.clock.ticks,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: { kind: 'verify_field', checkKind: 'dig_check' },
    } as unknown as FarmState['workOrders'][number];
    const filed = (options: {
      readonly imagery: boolean;
      readonly inspection: boolean;
    }): FarmState => ({
      ...base,
      workOrders: options.inspection
        ? [...base.workOrders, workOrder]
        : base.workOrders,
      extendedSystems: {
        ...base.extendedSystems,
        operationsLog: evidence.loggedActions.map((action, index) => ({
          id: `OPS-${index}`,
          yearIndex: 0,
          day: 1,
          phase: 'morning' as const,
          actor: 'agent',
          action,
          targetId: FIELD,
          filedByAgent: true,
        })),
        ...(options.imagery
          ? {
              imagery: {
                orders: [
                  {
                    id: 'IMG-ECO',
                    fieldId: FIELD,
                    productId: 'satellite_ndvi',
                    orderedYearIndex: 0,
                    orderedDay: 1,
                    validUntilDay: 365,
                    values: { vigour: 0.5, moisture: 0.5, nitrogen: 0.5 },
                    confidence: 0.9,
                  },
                ],
              },
            }
          : {}),
        ...(options.inspection
          ? {
              verification: {
                outcomes: [
                  {
                    key: 'WO-TPV:dig_check:0:1',
                    workOrderId: 'WO-TPV',
                    checkKind: 'dig_check' as const,
                    finding: 'PASS' as const,
                    reasons: [],
                    reworkHours: 0,
                    yearIndex: 0,
                    day: 1,
                  },
                ],
              },
            }
          : {}),
      },
    });
    const noImagery = verifyEcosystemCreditsFromState(
      filed({ imagery: false, inspection: true }),
      { record: bare, program, evidence },
    );
    expect(noImagery.accepted).toBe(false);
    expect(noImagery.reasons).toContain('missing_remote_sensing');
    const noInspection = verifyEcosystemCreditsFromState(
      filed({ imagery: true, inspection: false }),
      { record: bare, program, evidence },
    );
    expect(noInspection.accepted).toBe(false);
    expect(noInspection.reasons).toContain('missing_third_party_verification');
    const backed = verifyEcosystemCreditsFromState(
      filed({ imagery: true, inspection: true }),
      { record: bare, program, evidence },
    );
    expect(backed.accepted).toBe(true);
    // Derived from a 0.9-confidence reading, never from a caller answer.
    expect(backed.record.measurementUncertaintyPct).toBe(2.5);
  });
});

describe('ecosystem enrollment record identity', () => {
  test('enrollment carries the program credit unit before verification', () => {
    const program = ecosystemProgram('eco-carbon-cover');
    const record = ecosystemEnrollmentRecordForSeason({
      id: 'ECO-UNIT',
      program,
      fieldId: FIELD,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 5,
      yearIndex: 0,
      day: 1,
    });
    expect(record.creditUnit).toBe(program.credit_unit);
  });
});

async function eligibleSession(seed: string) {
  const run = await createRun({ seed });
  const field = run.state.fields.find((candidate) => candidate.id === FIELD);
  if (field === undefined) throw new TypeError(`missing ${FIELD}`);
  const state: FarmState = {
    ...run.state,
    extendedSystems: {
      ...run.state.extendedSystems,
      operationsLog: [
        {
          id: 'OPS-1',
          yearIndex: run.state.clock.yearIndex,
          day: run.state.clock.day,
          phase: run.state.clock.phase,
          actor: 'agent',
          action: 'plant',
          targetId: field.id,
          filedByAgent: true,
        },
      ],
    },
    ecosystemMarkets: {
      records: [
        {
          ...ecosystemEnrollmentRecordForSeason({
            id: 'ECO-DUP',
            program: ecosystemProgram('eco-carbon-cover'),
            fieldId: field.id,
            cropId: 'corn',
            practice: 'cover_crop',
            acres: 1,
            yearIndex: 0,
            day: 1,
          }),
          status: 'cancelled',
        },
      ],
    },
  };
  return { field, session: createSession({ ...run, state }) };
}

describe('season enrollment tool', () => {
  test('a reused record id is refused before any fee is charged', async () => {
    const { field, session } = await eligibleSession('slice-15b-record-id');
    const before = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'enroll_ecosystem_market_season', {
      programId: 'eco-carbon-cover',
      fieldId: field.id,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 1,
      recordId: 'ECO-DUP',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.finance.cashCents).toBe(before);
    expect(
      session.run.state.ecosystemMarkets?.records?.filter(
        (record) => record.id === 'ECO-DUP',
      ),
    ).toHaveLength(1);
  });

  test('omitted uncertainty stays absent so the engine can apply its floor', async () => {
    const { field, session } = await eligibleSession('slice-15b-uncertainty');
    const result = await invokeTool(session, 'enroll_ecosystem_market_season', {
      programId: 'eco-carbon-cover',
      fieldId: field.id,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 1,
    });
    expect(result.code).toBe('OK');
    const record = session.run.state.ecosystemMarkets?.records?.find(
      (candidate) => candidate.id !== 'ECO-DUP',
    );
    expect(record?.measurementUncertaintyPct).toBeUndefined();
  });
});

describe('caller logged actions on ecosystem eligibility', () => {
  test('the eligibility contract reads filed evidence, not caller actions', () => {
    const base = buildStartingState(catalog);
    const omitted = ecosystemFieldPracticeEligible(base, {
      fieldId: FIELD,
      acres: 5,
      practice: 'cover_crop',
    });
    const supplied = ecosystemFieldPracticeEligible(base, {
      fieldId: FIELD,
      acres: 5,
      practice: 'cover_crop',
      loggedActions: ['plant'],
    });
    expect(supplied).toEqual(omitted);
  });

  test('loggedActions is an optional input', () => {
    expectTypeOf<
      Parameters<typeof ecosystemFieldPracticeEligible>[1]['loggedActions']
    >().toEqualTypeOf<readonly string[] | undefined>();
  });
});

describe('land enterprise sweep ordering', () => {
  test('an expired fully committed field can be re-enrolled in one call', () => {
    const base = buildStartingState(catalog);
    const acres = fieldAcres(base);
    const enrolled = enrollLandEnterprise(
      base,
      FIELD,
      'conservation_easement',
      acres,
      base.clock,
    );
    if (!enrolled.ok) throw new TypeError(enrolled.code);
    expect(
      enrolled.state.fields.find((field) => field.id === FIELD)?.enterpriseUse,
    ).toBe('conservation_easement');
    const later: FarmState = {
      ...enrolled.state,
      clock: {
        ...enrolled.state.clock,
        yearIndex: enrolled.state.clock.yearIndex + 1,
        day: 1,
      },
    };
    const renewed = enrollLandEnterprise(
      later,
      FIELD,
      'conservation_easement',
      acres,
      later.clock,
    );
    expect(renewed.ok).toBe(true);
  });

  test('an active enrollment still refuses a second one', () => {
    const base = buildStartingState(catalog);
    const enrolled = enrollLandEnterprise(
      base,
      FIELD,
      'hunting_lease',
      10,
      base.clock,
    );
    if (!enrolled.ok) throw new TypeError(enrolled.code);
    expect(
      enrollLandEnterprise(
        enrolled.state,
        FIELD,
        'hunting_lease',
        10,
        enrolled.state.clock,
      ),
    ).toEqual({ ok: false, code: 'DUPLICATE_ENROLLMENT' });
  });
});

describe('land enterprise payment proration', () => {
  const band = LAND_ENTERPRISES.conservation_easement.annualPaymentCentsPerAcre;

  test('a late enrollment is paid for the remaining days only', () => {
    const base = buildStartingState(catalog);
    const late: FarmState = { ...base, clock: { ...base.clock, day: 300 } };
    const enrolled = enrollLandEnterprise(
      late,
      FIELD,
      'conservation_easement',
      10,
      late.clock,
    );
    if (!enrolled.ok) throw new TypeError(enrolled.code);
    const full = 10 * band;
    expect(enrolled.data.amountCents).toBe(
      Math.round((full * (365 - 300 + 1)) / 365),
    );
    expect(enrolled.data.amountCents).toBeLessThan(full);
  });

  test('an opening-day enrollment still pays the full annual band', () => {
    const base = buildStartingState(catalog);
    const enrolled = enrollLandEnterprise(
      base,
      FIELD,
      'conservation_easement',
      10,
      base.clock,
    );
    if (!enrolled.ok) throw new TypeError(enrolled.code);
    expect(enrolled.data.amountCents).toBe(10 * band);
  });
});

describe('agritourism coverage gate', () => {
  function withPolicy(sumInsuredCents: number): FarmState {
    const base = buildStartingState(catalog);
    return {
      ...base,
      programsState: {
        applications: [
          ...(base.programsState?.applications ?? []),
          encodeNonCropPolicy({
            policyId: 'TRACTOR-1',
            sumInsuredCents,
            rate: 0.02,
            renewalDay: base.clock.day,
            deductibleCents: 0,
            carriedCents: sumInsuredCents,
            requiredCents: sumInsuredCents,
          }),
        ],
        funds: base.programsState?.funds ?? {},
      },
    };
  }

  test('a nominal policy does not unlock a large event', () => {
    expect(nonCropCoverageForAgritourism(withPolicy(1), 25)).toBe(false);
  });

  test('a policy covering the published per-head exposure unlocks it', () => {
    expect(
      nonCropCoverageForAgritourism(
        withPolicy(25 * AGRITOURISM_LIABILITY_CENTS_PER_HEAD),
        25,
      ),
    ).toBe(true);
  });

  test('small events need no policy', () => {
    expect(nonCropCoverageForAgritourism(withPolicy(1), 20)).toBe(true);
  });
});
