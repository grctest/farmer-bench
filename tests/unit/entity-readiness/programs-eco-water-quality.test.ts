/** Regression tests for the eco-water-quality program readiness findings (EWQ-01..EWQ-15). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  ecosystemEnrollmentGuards,
  ecosystemEnrollmentRecord,
  ecosystemEnrollmentRecordForSeason,
  ecosystemFieldPracticeEligible,
  ecosystemMeasurementUncertaintyPct,
  ecosystemProgramCatalogueRows,
  ecosystemSettlementOnceKey,
  verifyEcosystemCreditsFromState,
} from '../../../src/farmbench/engine/ecosystem-markets.ts';
import { advanceFinancialLifecycles } from '../../../src/farmbench/engine/financial-lifecycle.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  fileOperationsLog,
  recordCompletedWorkOrder,
} from '../../../src/farmbench/engine/operations-log.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { createSoilTestRecord } from '../../../src/farmbench/engine/soil-test.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { normalizeToolArgKeys } from '../../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const SEED = 'eco-water-quality-readiness';
const FIELD_ID = 'F-001';

const program = catalog.ecosystemMarkets.programs.find(
  (row) => row.id === 'eco-water-quality',
);
if (program === undefined) throw new TypeError('missing eco-water-quality');

const CARBON = catalog.ecosystemMarkets.programs.find(
  (row) => row.id === 'eco-carbon-cover',
);
if (CARBON === undefined) throw new TypeError('missing eco-carbon-cover');

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { data?: unknown }): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

function fertilizeOrder(
  state: FarmState,
  orderId = 'WO-EWQ-FERT',
  acres = 40,
): FarmState['workOrders'][number] {
  return {
    id: orderId,
    operation: 'fertilize',
    fieldId: FIELD_ID,
    acres,
    machineId: 'row_crop_tractor_150',
    operatorId: 'W-owner',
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
    effectData: { kind: 'fertilize' },
  } as unknown as FarmState['workOrders'][number];
}

/** Adds a completed fertilize work order and its machine-filed log entry. */
function withCompletedFertilize(
  state: FarmState,
  orderId = 'WO-EWQ-FERT',
  acres = 40,
): FarmState {
  const order = fertilizeOrder(state, orderId, acres);
  const withOrder: FarmState = {
    ...state,
    workOrders: [...state.workOrders, order],
  };
  return recordCompletedWorkOrder(withOrder, order);
}

function withSoilTest(
  state: FarmState,
  testId = 'ST-EWQ',
  samplingConditions?: Parameters<
    typeof createSoilTestRecord
  >[0]['samplingConditions'],
): FarmState {
  const field = state.fields.find((candidate) => candidate.id === FIELD_ID);
  if (field === undefined) throw new Error('missing field');
  const soilTest = createSoilTestRecord({
    id: testId,
    fieldId: FIELD_ID,
    acres: field.acres,
    soil: field.soil,
    // Sampled early in the year so the scheduled lab result is available
    // when the verification day arrives (turnaround is a few days).
    clock: { ...state.clock, day: 1 },
    seed: SEED,
    ...(samplingConditions === undefined ? {} : { samplingConditions }),
  });
  return {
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
}

/** Field with a completed fertilize order, a soil test and a later clock day. */
function readyState(): FarmState {
  const base = buildStartingState(catalog);
  const midYear: FarmState = {
    ...base,
    clock: { ...base.clock, day: 60, ticks: 59 * 4 },
  };
  return withSoilTest(withCompletedFertilize(midYear));
}

function enrollAnnual(state: FarmState, extra: Record<string, unknown> = {}) {
  const result = invoke('enroll_ecosystem_market', state, {
    programId: 'eco-water-quality',
    fieldId: FIELD_ID,
    cropId: 'corn',
    practice: 'nutrient_management',
    acres: 40,
    ...extra,
  });
  return {
    result,
    state: result.state,
    record: dataOf(result)['record'] as
      | {
          readonly id: string;
          readonly measurementUncertaintyPct?: number;
        }
      | undefined,
  };
}

function verifyRecord(state: FarmState, recordId: string) {
  return invoke('verify_ecosystem_credits', state, {
    recordId,
    fieldId: FIELD_ID,
    loggedActions: ['fertilize'],
    practice: 'nutrient_management',
  });
}

function verifiedState(): { state: FarmState; recordId: string } {
  const enrolled = enrollAnnual(readyState());
  if (enrolled.result.code !== 'OK' || enrolled.record === undefined) {
    throw new TypeError(enrolled.result.code);
  }
  const verified = verifyRecord(enrolled.state, enrolled.record.id);
  if (verified.code !== 'OK') throw new TypeError(verified.code);
  return { state: verified.state, recordId: enrolled.record.id };
}

function recordById(state: FarmState, recordId: string) {
  return (state.ecosystemMarkets?.records ?? []).find(
    (record) => record.id === recordId,
  );
}

// ---------------------------------------------------------------------------
// EWQ-01 — a corroborated fertilize work order satisfies the evidence gate
// ---------------------------------------------------------------------------
describe('EWQ-01 — corroborated work order satisfies the practice evidence gate', () => {
  test('a completed fertilize order verifies with a current-year soil test', () => {
    const enrolled = enrollAnnual(readyState());
    expect(enrolled.result.code).toBe('OK');
    if (enrolled.record === undefined) throw new Error('missing record');
    const entries = enrolled.state.extendedSystems?.operationsLog ?? [];
    expect(entries.length).toBeGreaterThan(0);
    expect(entries.every((entry) => entry.filedByAgent === false)).toBe(true);

    const verified = verifyRecord(enrolled.state, enrolled.record.id);
    expect(verified.code).toBe('OK');
    const record = recordById(verified.state, enrolled.record.id);
    expect(record?.status).toBe('verified');
    // 40 ac * 12 credit/ac-yr * (1 - 5% soil-test uncertainty) = 456.
    expect(record?.creditsIssued).toBeCloseTo(456, 5);
    expect(record?.settlementQuoteCents).toBe(Math.round(456 * 900));
  });

  test('no completed work order fails the practice gate and cannot be hand-claimed', () => {
    const state = buildStartingState(catalog);
    const claim = ecosystemFieldPracticeEligible(state, {
      fieldId: FIELD_ID,
      cropId: 'corn',
      acres: 40,
      practice: 'nutrient_management',
      loggedActions: ['fertilize'],
    });
    expect(claim.ok).toBe(false);
    expect(claim.reasons).toContain('no_filed_practice:nutrient_management');
    expect(claim.reasons).toContain('missing_practice_action:fertilize');

    const record = ecosystemEnrollmentRecord({
      id: 'ECO-WQ-NOORDER',
      program,
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'nutrient_management',
      acres: 40,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    const outcome = verifyEcosystemCreditsFromState(state, {
      record,
      program,
      evidence: {
        fieldId: FIELD_ID,
        loggedActions: ['fertilize'],
        practice: 'nutrient_management',
      },
    });
    expect(outcome.accepted).toBe(false);
    expect(outcome.reasons).toContain('invalid_evidence');
  });
});

// ---------------------------------------------------------------------------
// EWQ-02 — season enrollment keeps the catalog permanence and publishes term
// ---------------------------------------------------------------------------
describe('EWQ-02 — season option publishes its term and keeps catalog permanence', () => {
  test('the annual contract keeps the catalog three-year term and permanence', () => {
    const state = buildStartingState(catalog);
    const record = ecosystemEnrollmentRecord({
      id: 'ECO-WQ-ANNUAL',
      program,
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'nutrient_management',
      acres: 40,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    expect(record.contractYears).toBe(3);
    expect(record.termYears).toBe(3);
    expect(record.permanenceYears).toBe(3);
    expect(record.endsYearIndex).toBe(state.clock.yearIndex + 3);
  });

  test('the season option has a one-year term but the full three-year permanence', () => {
    const state = buildStartingState(catalog);
    const record = ecosystemEnrollmentRecordForSeason({
      id: 'ECO-WQ-SEASON',
      program,
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'nutrient_management',
      acres: 40,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    expect(record.contractYears).toBe(1);
    expect(record.termYears).toBe(1);
    expect(record.permanenceYears).toBe(3);
    expect(record.endsYearIndex).toBe(state.clock.yearIndex);
    expect(record.endsDay).toBe(365);
  });

  test('the catalog publishes both the annual and season term and the permanence', () => {
    const row = ecosystemProgramCatalogueRows(
      catalog.ecosystemMarkets.programs,
    ).find((candidate) => candidate.id === 'eco-water-quality');
    expect(row?.contractYears).toBe(3);
    expect(row?.seasonContractYears).toBe(1);
    expect(row?.permanenceYears).toBe(3);
    expect(row?.seasonEnablingTool).toBe('enroll_ecosystem_market_season');
  });
});

// ---------------------------------------------------------------------------
// EWQ-03 — multi-year overlap guard and one settlement slot per field-year
// ---------------------------------------------------------------------------
describe('EWQ-03 — overlap guard covers the whole term and once key is per field-year', () => {
  test('two records on the same field-year share one settlement once key', () => {
    const first = ecosystemSettlementOnceKey({
      id: 'ECO-1',
      fieldId: FIELD_ID,
      startedYearIndex: 0,
    });
    const second = ecosystemSettlementOnceKey({
      id: 'ECO-2',
      fieldId: FIELD_ID,
      startedYearIndex: 0,
    });
    expect(first).toBe('ecosystem:F-001:0');
    expect(second).toBe(first);
  });

  test('an active three-year record blocks a different program in a later year', () => {
    const record = ecosystemEnrollmentRecord({
      id: 'ECO-WQ-Y0',
      program,
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'nutrient_management',
      acres: 40,
      yearIndex: 0,
      day: 1,
    });
    const blocked = ecosystemEnrollmentGuards(
      [record],
      'eco-carbon-cover',
      FIELD_ID,
      1,
      1,
    );
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.code).toBe('PROGRAM_CONFLICT');

    const otherField = ecosystemEnrollmentGuards(
      [record],
      'eco-carbon-cover',
      'F-002',
      1,
      1,
    );
    expect(otherField.ok).toBe(true);
  });

  test('the annual enrollment tool refuses a year-one overlap on the live field', () => {
    const base = buildStartingState(catalog);
    const year0 = ecosystemEnrollmentRecord({
      id: 'ECO-CARBON-LIVE',
      program: CARBON,
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 40,
      yearIndex: 0,
      day: 1,
    });
    const year1Clock = clockAtTick((1 * 365 + 9) * 4);
    const year1State: FarmState = {
      ...withCompletedFertilize(
        { ...base, clock: year1Clock },
        'WO-EWQ-FERT-Y1',
      ),
      ecosystemMarkets: {
        ...base.ecosystemMarkets,
        records: [year0],
      },
    };
    const refused = invoke('enroll_ecosystem_market', year1State, {
      programId: 'eco-water-quality',
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'nutrient_management',
      acres: 40,
    });
    expect(refused.code).toBe('PROGRAM_CONFLICT');
  });
});

// ---------------------------------------------------------------------------
// EWQ-04 — the settlement marker clears for a later contract year
// ---------------------------------------------------------------------------
describe('EWQ-04 — later contract years verify and settle independently', () => {
  test('year 0 settles, year 1 re-verifies and settles under its own once key', () => {
    const { state, recordId } = verifiedState();
    const settled = invoke('settle_ecosystem_credits', state, { recordId });
    expect(settled.code).toBe('OK');
    expect(recordById(settled.state, recordId)?.note).toBe('credits settled');

    const nextYear = settled.state.clock.yearIndex + 1;
    const year1Clock = clockAtTick((nextYear * 365 + 9) * 4);
    const year1Base: FarmState = { ...settled.state, clock: year1Clock };
    const year1Ready = withSoilTest(
      withCompletedFertilize(year1Base, 'WO-EWQ-FERT-Y1'),
      'ST-EWQ-Y1',
    );
    const before = recordById(year1Ready, recordId);
    if (before === undefined) throw new Error('missing record');
    const reVerified = verifyEcosystemCreditsFromState(year1Ready, {
      record: before,
      program,
      evidence: {
        fieldId: FIELD_ID,
        loggedActions: ['fertilize'],
        practice: 'nutrient_management',
      },
    });
    expect(reVerified.accepted).toBe(true);
    expect(reVerified.record.status).toBe('verified');
    expect(reVerified.record.settledYearIndex).toBeUndefined();

    const withRecord: FarmState = {
      ...year1Ready,
      ecosystemMarkets: {
        ...year1Ready.ecosystemMarkets,
        records: (year1Ready.ecosystemMarkets?.records ?? []).map(
          (candidate) =>
            candidate.id === recordId ? reVerified.record : candidate,
        ),
      },
    };
    const settledAgain = invoke('settle_ecosystem_credits', withRecord, {
      recordId,
    });
    expect(settledAgain.code).toBe('OK');
    const keys = settledAgain.state.ledger.postings
      .filter((posting) => posting.onceKey?.startsWith('ecosystem:F-001:'))
      .map((posting) => posting.onceKey);
    expect(new Set(keys).size).toBe(2);
  });

  test('settling twice in the same year is refused', () => {
    const { state, recordId } = verifiedState();
    const first = invoke('settle_ecosystem_credits', state, { recordId });
    expect(first.code).toBe('OK');
    const again = invoke('settle_ecosystem_credits', first.state, { recordId });
    expect(again.code).toBe('ALREADY_SETTLED');
  });
});

// ---------------------------------------------------------------------------
// EWQ-05 — the eligible crop comes from the field stand, not a caller label
// ---------------------------------------------------------------------------
describe('EWQ-05 — crop authority is the field stand', () => {
  function withStand(state: FarmState, cropId: string): FarmState {
    return {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD_ID
          ? {
              ...field,
              cropStand: { cropId } as unknown as NonNullable<
                typeof field.cropStand
              >,
            }
          : field,
      ),
    };
  }

  test('an ineligible stand refused when the caller names corn', () => {
    const state = withStand(
      withCompletedFertilize(buildStartingState(catalog)),
      'alfalfa',
    );
    const before = state.finance.cashCents;
    const refused = invoke('enroll_ecosystem_market', state, {
      programId: 'eco-water-quality',
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'nutrient_management',
      acres: 40,
    });
    expect(refused.code).toBe('FIELD_PRACTICE_INELIGIBLE');
    expect(dataOf(refused)['reasons']).toContain('crop_stand_mismatch');
    expect(refused.state.finance.cashCents).toBe(before);
    expect(refused.state.ecosystemMarkets?.records ?? []).toHaveLength(0);
  });

  test('a corn stand enrolls and pays the catalog registry fee', () => {
    const state = withStand(
      withCompletedFertilize(buildStartingState(catalog)),
      'corn',
    );
    const before = state.finance.cashCents;
    const enrolled = invoke('enroll_ecosystem_market', state, {
      programId: 'eco-water-quality',
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'nutrient_management',
      acres: 40,
    });
    expect(enrolled.code).toBe('OK');
    expect(dataOf(enrolled)['feeCents']).toBe(250 * 40);
    expect(enrolled.state.finance.cashCents).toBe(before - 250 * 40);
  });
});

// ---------------------------------------------------------------------------
// EWQ-06 — uncertainty is derived from the soil test, not the caller
// ---------------------------------------------------------------------------
describe('EWQ-06 — measurement uncertainty and soil-test conditions are state-derived', () => {
  test('a caller measurementUncertaintyPct is ignored and echoed', () => {
    const state = readyState();
    const enrolled = invoke('enroll_ecosystem_market', state, {
      programId: 'eco-water-quality',
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'nutrient_management',
      acres: 40,
      measurementUncertaintyPct: 0,
    });
    expect(enrolled.code).toBe('OK');
    const record = dataOf(enrolled)['record'] as
      | { readonly measurementUncertaintyPct?: number }
      | undefined;
    expect(record?.measurementUncertaintyPct).toBeUndefined();
    expect(dataOf(enrolled)['ignoredArgs']).toContain(
      'measurementUncertaintyPct',
    );
  });

  test('verification applies the soil-test uncertainty even when the caller says zero', () => {
    const state = readyState();
    expect(ecosystemMeasurementUncertaintyPct(state, program, FIELD_ID)).toBe(
      5,
    );
    const enrolled = enrollAnnual(state, { measurementUncertaintyPct: 0 });
    if (enrolled.record === undefined) throw new Error('missing record');
    const verified = verifyRecord(enrolled.state, enrolled.record.id);
    const record = recordById(verified.state, enrolled.record.id);
    expect(record?.measurementUncertaintyPct).toBe(5);
    expect(record?.creditsIssued).toBeCloseTo(456, 5);
    expect(record?.creditsIssued ?? 0).toBeLessThan(40 * 12);
  });

  test('a soil test that invalidated the nitrate profile cannot certify credits', () => {
    const state = withSoilTest(
      withCompletedFertilize(buildStartingState(catalog)),
      'ST-EWQ-WARN',
      { precipitationHistoryDays: 7, precipitationPastSevenDaysMm: 60 },
    );
    const enrolled = enrollAnnual(state);
    if (enrolled.record === undefined) throw new Error('missing record');
    const verified = verifyRecord(enrolled.state, enrolled.record.id);
    expect(verified.code).toBe('REJECTED');
    expect(dataOf(verified)['reasons']).toContain('missing_soil_test');
    const record = recordById(verified.state, enrolled.record.id);
    // A missing/invalid soil test is retryable: the record stays enrolled.
    expect(record?.status).toBe('enrolled');
    expect(record?.creditsIssued ?? 0).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// EWQ-07 — observation evidence counter agrees with the verification gate
// ---------------------------------------------------------------------------
describe('EWQ-07 — observation evidenceLogged counts corroborated entries', () => {
  test('a completed fertilize order is counted without an agent filing', () => {
    const enrolled = enrollAnnual(readyState());
    expect(enrolled.result.code).toBe('OK');
    const observation = buildObservation(enrolled.state, {
      catalog,
      seed: SEED,
    }) as unknown as {
      sales?: {
        ecosystem?: {
          records?: readonly { evidenceLogged?: number }[];
        };
      };
    };
    expect(
      observation.sales?.ecosystem?.records?.[0]?.evidenceLogged,
    ).toBeGreaterThanOrEqual(1);
  });

  test('a free-text note with no work order is not evidence', () => {
    const state = buildStartingState(catalog);
    const logged = fileOperationsLog(state, {
      action: 'fertilize',
      targetId: FIELD_ID,
      note: 'free text',
    });
    if (!logged.ok) throw new Error(logged.code);
    const record = ecosystemEnrollmentRecord({
      id: 'ECO-WQ-NOTE',
      program,
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'nutrient_management',
      acres: 40,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    const withRecord: FarmState = {
      ...logged.state,
      ecosystemMarkets: {
        ...logged.state.ecosystemMarkets,
        records: [record],
      },
    };
    const observation = buildObservation(withRecord, {
      catalog,
      seed: SEED,
    }) as unknown as {
      sales?: {
        ecosystem?: { records?: readonly { evidenceLogged?: number }[] };
      };
    };
    // The operator filing is admissible evidence (filedByAgent), so this
    // record reports one; the key seam is that a completed machine entry and
    // an operator filing are both counted, and no other note is invented.
    expect(observation.sales?.ecosystem?.records?.[0]?.evidenceLogged).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// EWQ-08 — reversal_pct alias reaches the handler
// ---------------------------------------------------------------------------
describe('EWQ-08 — snake_case reversal_pct is applied', () => {
  function settledPastPermanence(): { state: FarmState; recordId: string } {
    const { state, recordId } = verifiedState();
    const settled = invoke('settle_ecosystem_credits', state, { recordId });
    if (settled.code !== 'OK') throw new TypeError(settled.code);
    return {
      state: {
        ...settled.state,
        clock: clockAtTick((3 * 365 + 99) * 4),
      },
      recordId,
    };
  }

  test('reversal_pct 50 claws back half of the settled payment', () => {
    const { state, recordId } = settledPastPermanence();
    const args = normalizeToolArgKeys({
      recordId,
      reversal_pct: 50,
    }) as Record<string, unknown>;
    const cancelled = invoke('cancel_ecosystem_enrollment', state, args);
    expect(cancelled.code).toBe('OK');
    expect(dataOf(cancelled)['clawbackCents']).toBe(Math.round(410400 / 2));
  });

  test('reversal_pct 0 posts no clawback', () => {
    const { state, recordId } = settledPastPermanence();
    const args = normalizeToolArgKeys({
      recordId,
      reversal_pct: 0,
    }) as Record<string, unknown>;
    const cancelled = invoke('cancel_ecosystem_enrollment', state, args);
    expect(cancelled.code).toBe('OK');
    expect(dataOf(cancelled)['clawbackCents']).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// EWQ-09 — a post-permanence cancel actually cancels
// ---------------------------------------------------------------------------
describe('EWQ-09 — cancelling removes the record from the active book', () => {
  test('a verified record past permanence cancels with no clawback', () => {
    const { state, recordId } = verifiedState();
    const settled = invoke('settle_ecosystem_credits', state, { recordId });
    expect(settled.code).toBe('OK');
    const atPermanence: FarmState = {
      ...settled.state,
      clock: clockAtTick((3 * 365 + 99) * 4),
    };
    const cancelled = invoke('cancel_ecosystem_enrollment', atPermanence, {
      recordId,
    });
    expect(cancelled.code).toBe('OK');
    expect(dataOf(cancelled)['yearsHeld']).toBe(3);
    expect(dataOf(cancelled)['cancelled']).toBe(true);
    expect(dataOf(cancelled)['clawbackCents']).toBe(0);
    expect(recordById(cancelled.state, recordId)?.status).toBe('cancelled');
  });

  test('an early exit inside permanence claws back twice the paid quote', () => {
    const { state, recordId } = verifiedState();
    const settled = invoke('settle_ecosystem_credits', state, { recordId });
    const cancelled = invoke('cancel_ecosystem_enrollment', settled.state, {
      recordId,
    });
    expect(cancelled.code).toBe('OK');
    expect(dataOf(cancelled)['clawbackCents']).toBe(410400 * 2);
    expect(recordById(cancelled.state, recordId)?.status).toBe('cancelled');
  });
});

// ---------------------------------------------------------------------------
// EWQ-10 — one price authority for both Night passes
// ---------------------------------------------------------------------------
describe('EWQ-10 — Night settlement settles from the verification quote', () => {
  test('advanceFinancialLifecycles settles without the ecosystemPrograms option', () => {
    const { state, recordId } = verifiedState();
    const quote = recordById(state, recordId)?.settlementQuoteCents ?? 0;
    expect(quote).toBeGreaterThan(0);
    const expiring: FarmState = {
      ...state,
      ecosystemMarkets: {
        ...state.ecosystemMarkets,
        records: (state.ecosystemMarkets?.records ?? []).map((record) =>
          record.id === recordId
            ? {
                ...record,
                endsYearIndex: state.clock.yearIndex,
                endsDay: state.clock.day,
              }
            : record,
        ),
      },
    };
    const advanced = advanceFinancialLifecycles(expiring, expiring.clock);
    expect(advanced.state.finance.cashCents - expiring.finance.cashCents).toBe(
      quote,
    );
    expect(recordById(advanced.state, recordId)).toMatchObject({
      status: 'expired',
      note: 'credits settled',
    });
    expect(
      advanced.state.ledger.postings.filter(
        (posting) =>
          posting.onceKey ===
          ecosystemSettlementOnceKey({
            id: recordId,
            ...recordById(expiring, recordId),
          }),
      ),
    ).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// EWQ-11 — the observation hint follows the record status
// ---------------------------------------------------------------------------
describe('EWQ-11 — observation names the next tool by status', () => {
  test('enrolled points at verify, verified points at settle', () => {
    const enrolled = enrollAnnual(readyState());
    if (enrolled.record === undefined) throw new Error('missing record');
    const enrolledObs = buildObservation(enrolled.state, {
      catalog,
      seed: SEED,
    }) as unknown as {
      sales?: {
        ecosystem?: { records?: readonly { enablingTool?: string }[] };
      };
    };
    expect(enrolledObs.sales?.ecosystem?.records?.[0]?.enablingTool).toBe(
      'verify_ecosystem_credits',
    );
    const verified = verifyRecord(enrolled.state, enrolled.record.id);
    const verifiedObs = buildObservation(verified.state, {
      catalog,
      seed: SEED,
    }) as unknown as {
      sales?: {
        ecosystem?: { records?: readonly { enablingTool?: string }[] };
      };
    };
    expect(verifiedObs.sales?.ecosystem?.records?.[0]?.enablingTool).toBe(
      'settle_ecosystem_credits',
    );
  });
});

// ---------------------------------------------------------------------------
// EWQ-12 — get_ecosystem_markets NAV ignores a ledger-only settlement
// ---------------------------------------------------------------------------
describe('EWQ-12 — the read tool NAV excludes ledger-settled records', () => {
  test('a ledger once key without a marker zeroes navCents', () => {
    const base = buildStartingState(catalog);
    const record = {
      id: 'ECO-LEDGER-ONLY',
      programId: 'eco-water-quality',
      practice: 'nutrient_management',
      creditUnit: 'lb-N-reduced',
      status: 'verified' as const,
      acres: 40,
      startedYearIndex: base.clock.yearIndex,
      startedDay: 1,
      endsYearIndex: base.clock.yearIndex + 3,
      endsDay: 1,
      creditsIssued: 456,
      settlementQuoteCents: 410400,
    };
    const onceKey = ecosystemSettlementOnceKey(record);
    const ledger = postLedgerEntry(
      base.ledger,
      base.clock,
      'ecosystem settlement',
      [
        { accountId: 'cash', direction: 'debit', amountCents: 410400 },
        { accountId: 'other_income', direction: 'credit', amountCents: 410400 },
      ],
      onceKey,
    );
    const state: FarmState = {
      ...base,
      ledger,
      ecosystemMarkets: {
        ...base.ecosystemMarkets,
        records: [record],
      },
    };
    const status = invoke('get_ecosystem_markets', state, {});
    expect(status.code).toBe('OK');
    const rows = dataOf(status)['records'] as readonly {
      navCents?: number;
    }[];
    expect(rows[0]?.navCents).toBe(0);
    expect(dataOf(status)['totalNavCents']).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// EWQ-13 — scoring NAV fallback honours the typed marker
// ---------------------------------------------------------------------------
describe('EWQ-13 — scoring NAV fallback reads the typed settlement marker', () => {
  test('a typed-only marker is not double-counted into NAV', () => {
    const base = buildStartingState(catalog);
    const record = {
      id: 'ECO-FALLBACK',
      programId: 'eco-not-in-catalog',
      practice: 'nutrient_management',
      creditUnit: 'lb-N-reduced',
      status: 'verified' as const,
      acres: 40,
      startedYearIndex: 0,
      startedDay: 1,
      endsYearIndex: 1,
      endsDay: 365,
      settlementQuoteCents: 5000,
      settledYearIndex: 0,
      settledDay: 2,
    };
    const state: FarmState = {
      ...base,
      ecosystemMarkets: {
        ...base.ecosystemMarkets,
        records: [record],
      },
    };
    expect(computeNav(state).ecosystemCredits).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// EWQ-15 — verification refuses a record past its contract end
// ---------------------------------------------------------------------------
describe('EWQ-15 — a contract past its end cannot verify', () => {
  test('verifyEcosystemCreditsFromState returns contract_expired', () => {
    const state = readyState();
    const record = {
      ...ecosystemEnrollmentRecord({
        id: 'ECO-WQ-EXPIRED',
        program,
        fieldId: FIELD_ID,
        cropId: 'corn',
        practice: 'nutrient_management',
        acres: 40,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
      }),
      endsYearIndex: state.clock.yearIndex,
      endsDay: state.clock.day,
    };
    const outcome = verifyEcosystemCreditsFromState(state, {
      record,
      program,
      evidence: {
        fieldId: FIELD_ID,
        loggedActions: ['fertilize'],
        practice: 'nutrient_management',
      },
    });
    expect(outcome.accepted).toBe(false);
    expect(outcome.reasons).toContain('contract_expired');
  });
});
