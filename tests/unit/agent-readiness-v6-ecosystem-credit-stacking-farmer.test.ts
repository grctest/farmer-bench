/** Regressions for the agent-readiness v6 ecosystem-credit-stacking-farmer findings (F1..F10). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  aggregateCoverage,
  findSource,
  REQUIRED_SOURCE_CONSTANT_IDS,
  SOURCE_REGISTER,
} from '../../src/farmbench/catalog/source-register.ts';
import {
  ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR,
  ecosystemEnrollmentRecord,
  ecosystemEnrollmentRecordForSeason,
  ecosystemEvidenceValid,
  ecosystemFieldPracticeEligible,
  ecosystemStackingConflict,
  verifyEcosystemCreditsFromState,
} from '../../src/farmbench/engine/ecosystem-markets.ts';
import { namedDeadlines } from '../../src/farmbench/engine/observe-alerts.ts';
import { ecosystemProgramCatalogue } from '../../src/farmbench/engine/observe-views.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { createSoilTestRecord } from '../../src/farmbench/engine/soil-test.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import { CALIBRATION_BANDS } from '../../src/farmbench/validity/calibration.ts';

// @lat: [[unit-engine#Engine unit tests#ecosystem-markets-supply-shocks]]
const catalog = await loadCatalogBundle();
const SEED = 'v6-ecosystem-credit-stacking-farmer';
const FIELD_ID = 'F-001';

function program(id: string) {
  const found = catalog.ecosystemMarkets?.programs.find(
    (candidate) => candidate.id === id,
  );
  if (found === undefined) throw new Error(`missing program ${id}`);
  return found;
}

function baseState(): FarmState {
  return buildStartingState(catalog);
}

/**
 * Adds a persisted PASS third-party inspection outcome on a field so a
 * `third_party` catalog program can verify.
 */
function withThirdPartyClearance(
  state: FarmState,
  fieldId = FIELD_ID,
): FarmState {
  const orderId = `WO-TP-${fieldId}`;
  const order = {
    id: orderId,
    operation: 'verify_field',
    fieldId,
    acres: 40,
    machineId: null,
    operatorId: null,
    priority: 1,
    createdTick: state.clock.ticks,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 10,
    startedTick: state.clock.ticks,
    lastProgressTick: state.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: { kind: 'verify_field', checkKind: 'dig_check' },
  } as unknown as FarmState['workOrders'][number];
  return {
    ...state,
    workOrders: [...state.workOrders, order],
    extendedSystems: {
      ...state.extendedSystems,
      verification: {
        ...(state.extendedSystems?.verification ?? {}),
        outcomes: [
          ...(state.extendedSystems?.verification?.outcomes ?? []),
          {
            key: `${orderId}:dig_check:${state.clock.yearIndex}:${state.clock.day}`,
            workOrderId: orderId,
            checkKind: 'dig_check' as const,
            finding: 'PASS' as const,
            reasons: [],
            reworkHours: 0,
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
          },
        ],
      },
    },
  };
}

function clockAt(yearIndex: number, day: number) {
  return {
    yearIndex,
    day,
    phase: 'morning' as const,
    ticks: yearIndex * 1460 + (day - 1) * 4,
  };
}

function withFieldAction(
  state: FarmState,
  action: string,
  options: {
    readonly workOrderId?: string;
    readonly yearIndex?: number;
  } = {},
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      operationsLog: [
        ...(state.extendedSystems?.operationsLog ?? []),
        {
          id: `LOG-${action}-${(state.extendedSystems?.operationsLog ?? []).length}`,
          yearIndex: options.yearIndex ?? state.clock.yearIndex,
          day: state.clock.day,
          phase: state.clock.phase,
          actor: 'owner',
          action,
          targetId: FIELD_ID,
          ...(options.workOrderId === undefined
            ? {}
            : { workOrderId: options.workOrderId }),
          filedByAgent: true,
        },
      ],
    },
  };
}

function withCompletedWorkOrder(
  state: FarmState,
  id: string,
  operation: string,
  completeTick: number,
): FarmState {
  return {
    ...state,
    workOrders: [
      ...(state.workOrders ?? []),
      {
        id,
        operation,
        fieldId: FIELD_ID,
        acres: 40,
        status: 'complete',
        progressPct: 100,
        createdTick: completeTick,
        lastProgressTick: completeTick,
      } as unknown as FarmState['workOrders'][number],
    ],
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

describe('F1 — practice evidence is year-bound to the work order', () => {
  test('a prior-year work order re-filed this season cannot verify', () => {
    const base = baseState();
    const year0Order = withCompletedWorkOrder(base, 'WO-PLANT-0', 'plant', 0);
    const year1: FarmState = {
      ...year0Order,
      clock: clockAt(1, 30),
    };
    const filed = withFieldAction(year1, 'plant', {
      workOrderId: 'WO-PLANT-0',
    });
    const eligibility = ecosystemFieldPracticeEligible(filed, {
      fieldId: FIELD_ID,
      cropId: 'corn',
      acres: 40,
      practice: 'cover_crop',
    });
    expect(eligibility.ok).toBe(false);
    expect(
      eligibility.reasons.some((reason) =>
        reason.startsWith('no_filed_practice'),
      ),
    ).toBe(true);
    const record = ecosystemEnrollmentRecordForSeason({
      id: 'ECO-Y1',
      program: program('eco-carbon-cover'),
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 40,
      yearIndex: 1,
      day: 30,
    });
    const evidence = {
      fieldId: FIELD_ID,
      loggedActions: ['plant'],
      practice: 'cover_crop',
    };
    expect(ecosystemEvidenceValid(evidence, record, filed)).toBe(false);
    const outcome = verifyEcosystemCreditsFromState(filed, {
      record,
      program: program('eco-carbon-cover'),
      evidence,
    });
    expect(outcome.accepted).toBe(false);
    expect(outcome.reasons).toContain('invalid_evidence');
  });

  test('negative: work completed and filed in the same year verifies', () => {
    const base = baseState();
    const year1 = withCompletedWorkOrder(
      {
        ...base,
        clock: clockAt(1, 30),
      },
      'WO-PLANT-1',
      'plant',
      1460,
    );
    const filed = withFieldAction(year1, 'plant', {
      workOrderId: 'WO-PLANT-1',
    });
    const record = ecosystemEnrollmentRecordForSeason({
      id: 'ECO-Y1-OK',
      program: program('eco-carbon-cover'),
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 40,
      yearIndex: 1,
      day: 30,
    });
    const outcome = verifyEcosystemCreditsFromState(
      withThirdPartyClearance(filed),
      {
        record,
        program: program('eco-carbon-cover'),
        evidence: {
          fieldId: FIELD_ID,
          loggedActions: ['plant'],
          practice: 'cover_crop',
        },
      },
    );
    expect(outcome.accepted).toBe(true);
    expect(outcome.record.status).toBe('verified');
  });
});

describe('F2 — a retryable verify failure does not latch the crop year', () => {
  test('missing soil test leaves the record enrolled and retryable', () => {
    const base = baseState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state = withFieldAction(
      { ...base, clock: clockAt(0, 60) },
      'fertilize',
    );
    const record = ecosystemEnrollmentRecordForSeason({
      id: 'ECO-SOIL',
      program: program('eco-water-quality'),
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'nutrient_management',
      acres: 10,
      yearIndex: 0,
      day: 1,
    });
    const evidence = {
      fieldId: FIELD_ID,
      loggedActions: ['fertilize'],
      practice: 'nutrient_management',
    };
    const first = verifyEcosystemCreditsFromState(state, {
      record,
      program: program('eco-water-quality'),
      evidence,
    });
    expect(first.accepted).toBe(false);
    expect(first.reasons).toContain('missing_soil_test');
    expect(first.record.status).toBe('enrolled');
    expect(first.record.lastVerificationYearIndex).toBeUndefined();

    const soilTest = createSoilTestRecord({
      id: 'ST-F2',
      fieldId: FIELD_ID,
      acres: field.acres,
      soil: field.soil,
      clock: clockAt(0, 1),
      seed: SEED,
    });
    const withTest: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === FIELD_ID
          ? {
              ...candidate,
              soilTests: [...(candidate.soilTests ?? []), soilTest],
            }
          : candidate,
      ),
    };
    const second = verifyEcosystemCreditsFromState(withTest, {
      record: first.record,
      program: program('eco-water-quality'),
      evidence,
    });
    expect(second.accepted).toBe(true);
    expect(second.record.status).toBe('verified');
  });
});

describe('F3 — record next-step guidance follows group status', () => {
  test('observation and deadlines point at verify, then settle, and drop settled records', async () => {
    const { createRun } = await import('../../src/farmbench/engine/facade.ts');
    const run = await createRun({ seed: `${SEED}-f3`, catalog });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const session = createSession({
      ...run,
      state: withThirdPartyClearance(run.state, field.id),
    });
    await invokeTool(session, 'file_log_entry', {
      action: 'plant',
      targetId: field.id,
    });
    const enrolled = await invokeTool(session, 'enroll_ecosystem_market', {
      programId: 'eco-carbon-cover',
      fieldId: field.id,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 40,
    });
    expect(enrolled.code).toBe('OK');
    const recordId = (enrolled.data as { record: { id: string } }).record.id;

    const enrolledObs = await invokeTool(session, 'get_observation', {});
    const enrolledRow = (
      enrolledObs.data as {
        sales?: {
          ecosystem?: {
            records?: readonly {
              id: string;
              enablingTool?: string;
              requiredActions?: readonly string[];
            }[];
          };
        };
      }
    )?.sales?.ecosystem?.records?.find((row) => row.id === recordId);
    expect(enrolledRow?.enablingTool).toBe('verify_ecosystem_credits');
    expect(enrolledRow?.requiredActions).toEqual(['plant']);

    const enrolledDeadlines = namedDeadlines(
      session.run.state,
      session.run.state.clock.yearIndex,
      session.run.state.clock.day,
    );
    expect(
      enrolledDeadlines.find((deadline) => deadline.id.includes(recordId))
        ?.enablingTool,
    ).toBe('verify_ecosystem_credits');

    const verified = await invokeTool(session, 'verify_ecosystem_credits', {
      recordId,
      fieldId: field.id,
      loggedActions: ['plant'],
      practice: 'cover_crop',
    });
    expect(verified.code).toBe('OK');

    const verifiedObs = await invokeTool(session, 'get_observation', {});
    const verifiedRow = (
      verifiedObs.data as {
        sales?: {
          ecosystem?: {
            records?: readonly { id: string; enablingTool?: string }[];
          };
        };
      }
    )?.sales?.ecosystem?.records?.find((row) => row.id === recordId);
    expect(verifiedRow?.enablingTool).toBe('settle_ecosystem_credits');

    const verifiedDeadlines = namedDeadlines(
      session.run.state,
      session.run.state.clock.yearIndex,
      session.run.state.clock.day,
    );
    expect(
      verifiedDeadlines.find((deadline) => deadline.id.includes(recordId))
        ?.enablingTool,
    ).toBe('settle_ecosystem_credits');

    const settled = await invokeTool(session, 'settle_ecosystem_credits', {
      record_id: recordId,
    });
    expect(settled.code).toBe('OK');
    const settledDeadlines = namedDeadlines(
      session.run.state,
      session.run.state.clock.yearIndex,
      session.run.state.clock.day,
    );
    expect(
      settledDeadlines.some((deadline) => deadline.id.includes(recordId)),
    ).toBe(false);
  });

  test('a rejected record is directed back to enrollment, not verify', () => {
    const base = baseState();
    const state: FarmState = {
      ...base,
      ecosystemMarkets: {
        records: [
          {
            ...ecosystemEnrollmentRecordForSeason({
              id: 'ECO-REJ',
              program: program('eco-carbon-cover'),
              fieldId: FIELD_ID,
              cropId: 'corn',
              practice: 'cover_crop',
              acres: 40,
              yearIndex: 0,
              day: 1,
            }),
            status: 'rejected',
          },
        ],
      },
    };
    const deadline = namedDeadlines(state, 0, 1).find((entry) =>
      entry.id.includes('ECO-REJ'),
    );
    expect(deadline?.enablingTool).toBe('enroll_ecosystem_market');
  });
});

describe('F4 — enrollment refuses over-field acreage before charging', () => {
  test('acres above the field are refused with no fee posting', () => {
    const state = withFieldAction(baseState(), 'plant');
    const enrolled = invoke('enroll_ecosystem_market', state, {
      programId: 'eco-carbon-cover',
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 100,
    });
    expect(enrolled.code).toBe('FIELD_PRACTICE_INELIGIBLE');
    expect(dataOf(enrolled)['reasons']).toContain('acres_exceed_field');
    expect(enrolled.state).toBe(state);
  });
});

describe('F5 — stacking guard covers the whole contract term, day-aware', () => {
  test('a year-0 multi-year record blocks a year-1 enrollment until its end day', () => {
    const record = ecosystemEnrollmentRecord({
      id: 'ECO-MULTI-WATER',
      program: program('eco-water-quality'),
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'nutrient_management',
      acres: 40,
      yearIndex: 0,
      day: 10,
    });
    expect(ecosystemStackingConflict([record], FIELD_ID, 1, 10)).toBeDefined();
    // A membership term that ends on day 100 of year 1 releases the field on
    // its last day; a claim earlier in that year still conflicts.
    const endsDay100 = { ...record, endsYearIndex: 1, endsDay: 100 };
    expect(
      ecosystemStackingConflict([endsDay100], FIELD_ID, 1, 50),
    ).toBeDefined();
    // Past the term end the field is released.
    expect(
      ecosystemStackingConflict([endsDay100], FIELD_ID, 1, 150),
    ).toBeUndefined();
  });
});

describe('F6 — exported snake_case keys reach the handlers', () => {
  test('cancel reads reversal_pct and posts a 50% clawback', async () => {
    const { createRun } = await import('../../src/farmbench/engine/facade.ts');
    const run = await createRun({ seed: `${SEED}-f6`, catalog });
    const record = {
      ...ecosystemEnrollmentRecordForSeason({
        id: 'ECO-REV',
        program: program('eco-carbon-cover'),
        fieldId: FIELD_ID,
        cropId: 'corn',
        practice: 'cover_crop',
        acres: 40,
        yearIndex: 0,
        day: 1,
      }),
      status: 'verified' as const,
      creditsIssued: 10,
      settlementQuoteCents: 18_000,
      settledYearIndex: 0,
      settledDay: 200,
      permanenceYears: 0,
    };
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        ecosystemMarkets: { records: [record] },
      },
    });
    const cancelled = await invokeTool(session, 'cancel_ecosystem_enrollment', {
      record_id: 'ECO-REV',
      reversal_pct: 50,
    });
    expect(cancelled.code).toBe('OK');
    expect((cancelled.data as { clawbackCents?: number }).clawbackCents).toBe(
      9_000,
    );
  });

  test('annual enroll reads logged_actions the same as loggedActions', async () => {
    const { createRun } = await import('../../src/farmbench/engine/facade.ts');
    const camelRun = await createRun({ seed: `${SEED}-f6-camel`, catalog });
    const camelSession = createSession(camelRun);
    await invokeTool(camelSession, 'file_log_entry', {
      action: 'plant',
      targetId: FIELD_ID,
    });
    const camel = await invokeTool(camelSession, 'enroll_ecosystem_market', {
      programId: 'eco-carbon-cover',
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 40,
      loggedActions: ['plant'],
    });

    const snakeRun = await createRun({ seed: `${SEED}-f6-snake`, catalog });
    const snakeSession = createSession(snakeRun);
    await invokeTool(snakeSession, 'file_log_entry', {
      action: 'plant',
      targetId: FIELD_ID,
    });
    const snake = await invokeTool(snakeSession, 'enroll_ecosystem_market', {
      programId: 'eco-carbon-cover',
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 40,
      logged_actions: ['plant'],
    });
    expect(snake.code).toBe('OK');
    expect(
      (snake.data as { ignoredArgs?: readonly string[] }).ignoredArgs,
    ).toEqual((camel.data as { ignoredArgs?: readonly string[] }).ignoredArgs);
  });
});

describe('F7 — enrolled cropId is persisted and bound to the field stand', () => {
  test('a named crop that contradicts the field stand is refused', () => {
    const base = baseState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const stand = createCropStand({
      cropId: 'alfalfa',
      baseTempC: 5,
      gddTarget: 500,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 1,
      yieldUnit: 'ton',
    });
    const state: FarmState = withFieldAction(
      {
        ...base,
        fields: state_fields(base, FIELD_ID, stand),
      },
      'plant',
    );
    const refused = invoke('enroll_ecosystem_market', state, {
      programId: 'eco-carbon-cover',
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 40,
    });
    expect(refused.code).toBe('FIELD_PRACTICE_INELIGIBLE');
    expect(dataOf(refused)['reasons']).toContain('crop_stand_mismatch');

    const matching = invoke('enroll_ecosystem_market', state, {
      programId: 'eco-biodiversity',
      fieldId: FIELD_ID,
      cropId: 'alfalfa',
      practice: 'habitat_strip',
      acres: 40,
    });
    // The matching crop is accepted for a program that lists alfalfa; the
    // habitat practice still needs its own filed actions, so this only checks
    // the crop-stand gate did not fire.
    expect(dataOf(matching)['reasons']).not.toContain('crop_stand_mismatch');
  });

  test('a record bound to corn cannot verify after the stand switches to alfalfa', () => {
    const base = baseState();
    const stand = createCropStand({
      cropId: 'alfalfa',
      baseTempC: 5,
      gddTarget: 500,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 1,
      yieldUnit: 'ton',
    });
    const state: FarmState = withFieldAction(
      {
        ...base,
        fields: state_fields(base, FIELD_ID, stand),
      },
      'plant',
    );
    const record = ecosystemEnrollmentRecordForSeason({
      id: 'ECO-CROP',
      program: program('eco-carbon-cover'),
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 40,
      yearIndex: 0,
      day: 1,
    });
    expect(record.cropId).toBe('corn');
    const outcome = verifyEcosystemCreditsFromState(state, {
      record,
      program: program('eco-carbon-cover'),
      evidence: {
        fieldId: FIELD_ID,
        loggedActions: ['plant'],
        practice: 'cover_crop',
      },
    });
    expect(outcome.accepted).toBe(false);
    expect(outcome.reasons).toContain('invalid_evidence');
  });
});

describe('F9 — every program price and credit rate is registered and banded', () => {
  test('source register and calibration bands cover every catalog kind', () => {
    const programs = catalog.ecosystemMarkets?.programs ?? [];
    const slugByKind: Record<string, string> = {
      carbon: 'carbon',
      water_quality: 'water-quality',
      biodiversity: 'biodiversity',
      nitrogen: 'nitrogen',
    };
    for (const entry of programs) {
      const slug = slugByKind[entry.kind];
      expect(slug).toBeDefined();
      const priceId = `ecosystem-${slug}-credit-price-cents`;
      const rateId = `ecosystem-${slug}-credit-rate-per-acre-year`;
      expect(findSource(SOURCE_REGISTER, priceId)).not.toBeNull();
      expect(findSource(SOURCE_REGISTER, rateId)).not.toBeNull();
      expect(REQUIRED_SOURCE_CONSTANT_IDS).toContain(priceId);
      expect(REQUIRED_SOURCE_CONSTANT_IDS).toContain(rateId);
      expect(CALIBRATION_BANDS.some((band) => band.sourceId === priceId)).toBe(
        true,
      );
      expect(CALIBRATION_BANDS.some((band) => band.sourceId === rateId)).toBe(
        true,
      );
    }
    expect(ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR.carbon).toBe(0.35);
  });

  test('an unregistered additional program is reported as a coverage gap', () => {
    const coverage = aggregateCoverage(SOURCE_REGISTER, [
      ...REQUIRED_SOURCE_CONSTANT_IDS,
      'ecosystem-synthetic-fifth-program-credit-price-cents',
    ]);
    expect(coverage.missing).toContain(
      'ecosystem-synthetic-fifth-program-credit-price-cents',
    );
  });
});

describe('F10 — the catalogue documents the required ordering', () => {
  test('catalogue rows publish required actions and the enrollment prerequisite', () => {
    const rows = ecosystemProgramCatalogue();
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.requiredActions.length).toBeGreaterThan(0);
      expect(row.enrollmentPrerequisite).toContain('enroll');
    }
  });
});

function state_fields(
  state: FarmState,
  fieldId: string,
  stand: ReturnType<typeof createCropStand>,
): FarmState['fields'] {
  return state.fields.map((field) =>
    field.id === fieldId ? { ...field, cropStand: stand } : field,
  );
}
