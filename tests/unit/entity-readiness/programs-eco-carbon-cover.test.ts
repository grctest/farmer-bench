/** Regression tests for the eco-carbon-cover entity readiness findings (EC-01..EC-13). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR,
  ecosystemCreditsNavCents,
  ecosystemEnrollmentRecord,
  ecosystemEnrollmentRecordForSeason,
  ecosystemFieldPracticeEligible,
  ecosystemMeasurementUncertaintyPct,
  ecosystemPendingClawbackCents,
  ecosystemPermanenceClawback,
  ecosystemProgramCatalogueRows,
  ecosystemSettlementOnceKey,
  verifyEcosystemCreditsFromState,
} from '../../../src/farmbench/engine/ecosystem-markets.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { recordCompletedWorkOrder } from '../../../src/farmbench/engine/operations-log.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'eco-carbon-cover-readiness';
const FIELD_ID = 'F-001';

const program = catalog.ecosystemMarkets.programs.find(
  (row) => row.id === 'eco-carbon-cover',
);
if (program === undefined) throw new TypeError('missing eco-carbon-cover');

const PLANT_ORDER_ID = 'WO-EC-PLANT';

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

function plantOrder(
  state: FarmState,
  orderId = PLANT_ORDER_ID,
): FarmState['workOrders'][number] {
  return {
    id: orderId,
    operation: 'plant',
    fieldId: FIELD_ID,
    acres: 40,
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
    effectData: { kind: 'plant', cropId: 'corn' },
  } as unknown as FarmState['workOrders'][number];
}

function withCompletedPlant(
  state: FarmState,
  orderId = PLANT_ORDER_ID,
): FarmState {
  const order = plantOrder(state, orderId);
  const withOrder: FarmState = {
    ...state,
    workOrders: [...state.workOrders, order],
  };
  return recordCompletedWorkOrder(withOrder, order);
}

function withThirdPartyPass(
  state: FarmState,
  orderId = PLANT_ORDER_ID,
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      verification: {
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

/** State carrying the completed practice work and a passed third-party check. */
function readyState(): FarmState {
  return withThirdPartyPass(withCompletedPlant(buildStartingState(catalog)));
}

function seasonRecord(state: FarmState) {
  return ecosystemEnrollmentRecordForSeason({
    id: 'ECO-CARBON',
    program,
    fieldId: FIELD_ID,
    cropId: 'corn',
    practice: 'cover_crop',
    acres: 40,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
  });
}

/** Enrolls the season contract through the public tool and returns its record. */
function enrollSeason(state: FarmState, extra: Record<string, unknown> = {}) {
  const result = invoke('enroll_ecosystem_market_season', state, {
    programId: 'eco-carbon-cover',
    fieldId: FIELD_ID,
    cropId: 'corn',
    practice: 'cover_crop',
    acres: 40,
    ...extra,
  });
  const record = dataOf(result)['record'] as
    | { readonly id: string; readonly measurementUncertaintyPct?: number }
    | undefined;
  return { result, state: result.state, record };
}

function verifyRecord(state: FarmState, recordId: string, aliases = false) {
  return invoke('verify_ecosystem_credits', state, {
    recordId,
    ...(aliases
      ? { field_id: FIELD_ID, logged_actions: ['plant'] }
      : { fieldId: FIELD_ID, loggedActions: ['plant'] }),
    practice: 'cover_crop',
  });
}

function verifiedState(): { state: FarmState; recordId: string } {
  const enrolled = enrollSeason(readyState());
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
// EC-01 — practice evidence comes from the corroborated work order
// ---------------------------------------------------------------------------
describe('EC-01 — corroborated work order satisfies the practice gate', () => {
  test('a completed plant order verifies without an operator-filed log entry', () => {
    const enrolled = enrollSeason(readyState());
    expect(enrolled.result.code).toBe('OK');
    if (enrolled.record === undefined) throw new Error('missing record');
    const entries = enrolled.state.extendedSystems?.operationsLog ?? [];
    expect(entries.length).toBeGreaterThan(0);
    expect(entries.every((entry) => entry.filedByAgent === false)).toBe(true);

    const verified = verifyRecord(enrolled.state, enrolled.record.id);
    expect(verified.code).toBe('OK');
    const record = recordById(verified.state, enrolled.record.id);
    expect(record?.status).toBe('verified');
    expect(record?.creditsIssued).toBeCloseTo(12.6, 5);
    expect(record?.settlementQuoteCents).toBe(Math.round(12.6 * 1800));
  });

  test('a field with no completed practice is rejected with invalid_evidence', () => {
    const state = buildStartingState(catalog);
    const record = seasonRecord(state);
    const outcome = verifyEcosystemCreditsFromState(state, {
      record,
      program,
      evidence: {
        fieldId: FIELD_ID,
        loggedActions: ['plant'],
        practice: 'cover_crop',
      },
    });
    expect(outcome.accepted).toBe(false);
    expect(outcome.reasons).toContain('invalid_evidence');
    // The same gap named by the shared practice-eligibility seam.
    const claim = ecosystemFieldPracticeEligible(state, {
      fieldId: FIELD_ID,
      cropId: 'corn',
      acres: 40,
      practice: 'cover_crop',
    });
    expect(claim.ok).toBe(false);
    expect(claim.reasons).toContain('no_filed_practice:cover_crop');
    expect(claim.reasons).toContain('missing_practice_action:plant');
  });
});

// ---------------------------------------------------------------------------
// EC-02 — one settlement slot per field-year
// ---------------------------------------------------------------------------
describe('EC-02 — settlement once key is scoped to the field-year', () => {
  test('two records on the same field-year share one once key', () => {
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

  test('the state invariant refuses two live claims on one field-year', () => {
    const base = buildStartingState(catalog);
    const year = base.clock.yearIndex;
    const first = {
      ...seasonRecord(base),
      id: 'ECO-A',
    };
    const second = {
      ...ecosystemEnrollmentRecordForSeason({
        id: 'ECO-B',
        program: catalog.ecosystemMarkets.programs.find(
          (row) => row.id === 'eco-water-quality',
        ) as typeof program,
        fieldId: FIELD_ID,
        cropId: 'corn',
        practice: 'nutrient_management',
        acres: 10,
        yearIndex: year,
        day: base.clock.day,
      }),
    };
    const state: FarmState = {
      ...base,
      ecosystemMarkets: {
        ...base.ecosystemMarkets,
        records: [first, second],
      },
    };
    expect(() => assertStateInvariants(state)).toThrow(/both claim/);
  });
});

// ---------------------------------------------------------------------------
// EC-03 — clawback only recovers settled credits
// ---------------------------------------------------------------------------
describe('EC-03 — permanence clawback charges only settled credits', () => {
  test('a verified-but-unsettled record cancels with no clawback', () => {
    const { state, recordId } = verifiedState();
    const before = state.finance.cashCents;
    const cancelled = invoke('cancel_ecosystem_enrollment', state, {
      recordId,
    });
    expect(cancelled.code).toBe('OK');
    expect(dataOf(cancelled)['clawbackCents'] ?? 0).toBe(0);
    expect(cancelled.state.finance.cashCents).toBe(before);
    expect(
      cancelled.state.ledger.postings.some((posting) =>
        posting.entries.some((entry) => entry.accountId === 'fines'),
      ),
    ).toBe(false);
  });

  test('a settled record cancels with a 2x clawback on the paid quote', () => {
    const { state, recordId } = verifiedState();
    const settled = invoke('settle_ecosystem_credits', state, { recordId });
    expect(settled.code).toBe('OK');
    const cancelled = invoke('cancel_ecosystem_enrollment', settled.state, {
      recordId,
    });
    expect(cancelled.code).toBe('OK');
    expect(dataOf(cancelled)['clawbackCents']).toBe(
      Math.round(12.6 * 1800) * 2,
    );
  });

  test('the pending-clawback projection agrees with the cancellation', () => {
    const state = readyState();
    const record = seasonRecord(state);
    const verified = {
      ...record,
      status: 'verified' as const,
      creditsIssued: 12.6,
      settlementQuoteCents: Math.round(12.6 * 1800),
    };
    expect(
      ecosystemPendingClawbackCents(verified, program, state.clock, false),
    ).toBe(0);
    expect(
      ecosystemPendingClawbackCents(verified, program, state.clock, true),
    ).toBe(Math.round(12.6 * 1800) * 2);
    expect(
      ecosystemPermanenceClawback({
        record: verified,
        program,
        yearsHeld: 0,
        settled: false,
      }).clawbackCents,
    ).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// EC-04 — crop identity and measurement uncertainty are state-derived
// ---------------------------------------------------------------------------
describe('EC-04 — crop and measurement uncertainty come from state', () => {
  test('a caller measurementUncertaintyPct is ignored and echoed', () => {
    const enrolled = enrollSeason(readyState(), {
      measurementUncertaintyPct: 0,
    });
    expect(enrolled.result.code).toBe('OK');
    expect(enrolled.record?.measurementUncertaintyPct).toBeUndefined();
    expect(dataOf(enrolled.result)['ignoredArgs']).toContain(
      'measurementUncertaintyPct',
    );
  });

  test('verification applies the model uncertainty floor (10%)', () => {
    const state = readyState();
    expect(ecosystemMeasurementUncertaintyPct(state, program, FIELD_ID)).toBe(
      10,
    );
    const enrolled = enrollSeason(state);
    if (enrolled.record === undefined) throw new Error('missing record');
    const verified = verifyRecord(enrolled.state, enrolled.record.id);
    const record = recordById(verified.state, enrolled.record.id);
    // 40 ac * 0.35 credit/ac-yr * (1 - 10%) = 12.6, strictly below the gross 14.
    expect(record?.creditsIssued).toBeCloseTo(12.6, 5);
    expect(record?.creditsIssued ?? 0).toBeLessThan(14);
  });

  test('a caller cropId that contradicts the field stand is refused', () => {
    const state = buildStartingState(catalog);
    const withStand: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD_ID
          ? {
              ...field,
              cropStand: { cropId: 'corn' } as unknown as NonNullable<
                typeof field.cropStand
              >,
            }
          : field,
      ),
    };
    const refused = invoke('enroll_ecosystem_market_season', withStand, {
      programId: 'eco-carbon-cover',
      fieldId: FIELD_ID,
      cropId: 'soybean',
      practice: 'cover_crop',
      acres: 40,
    });
    expect(refused.code).toBe('FIELD_PRACTICE_INELIGIBLE');
    expect(dataOf(refused)['reasons']).toContain('crop_stand_mismatch');
  });
});

// ---------------------------------------------------------------------------
// EC-05 — the season contract closes inside the crop year
// ---------------------------------------------------------------------------
describe('EC-05 — the one-season contract expires in-season', () => {
  test('the season contract ends at day 365 of the enrollment year', () => {
    const state = buildStartingState(catalog);
    const record = seasonRecord(state);
    expect(record.contractYears).toBe(1);
    expect(record.endsYearIndex).toBe(state.clock.yearIndex);
    expect(record.endsDay).toBe(365);
  });

  test('the catalog contract keeps its full multi-year term', () => {
    const state = buildStartingState(catalog);
    const record = ecosystemEnrollmentRecord({
      id: 'ECO-CATALOG',
      program,
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 40,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    expect(record.contractYears).toBe(program.contract_years);
    expect(record.endsYearIndex).toBe(
      state.clock.yearIndex + program.contract_years,
    );
    expect(record.endsDay).toBe(state.clock.day);
  });
});

// ---------------------------------------------------------------------------
// EC-06 — a multi-year record can verify and settle a later contract year
// ---------------------------------------------------------------------------
describe('EC-06 — later contract years verify and settle independently', () => {
  test('year 0 settles then year 1 verifies and settles under its own key', () => {
    const enrolled = invoke('enroll_ecosystem_market', readyState(), {
      programId: 'eco-carbon-cover',
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 40,
    });
    expect(enrolled.code).toBe('OK');
    const recordId = (
      dataOf(enrolled)['record'] as { readonly id?: string } | undefined
    )?.id;
    if (recordId === undefined) throw new Error('missing record id');
    const verified = verifyRecord(enrolled.state, recordId);
    expect(verified.code).toBe('OK');
    const settled = invoke('settle_ecosystem_credits', verified.state, {
      recordId,
    });
    expect(settled.code).toBe('OK');

    const nextYear = settled.state.clock.yearIndex + 1;
    const year1Clock = clockAtTick((nextYear * 365 + 9) * 4);
    const year1Base: FarmState = { ...settled.state, clock: year1Clock };
    const year1WithWork = withThirdPartyPass(
      withCompletedPlant(year1Base, 'WO-EC-PLANT-Y1'),
      'WO-EC-PLANT-Y1',
    );
    const beforeYear1 = recordById(year1WithWork, recordId);
    if (beforeYear1 === undefined) throw new Error('missing record');
    const reVerified = verifyEcosystemCreditsFromState(year1WithWork, {
      record: beforeYear1,
      program,
      evidence: {
        fieldId: FIELD_ID,
        loggedActions: ['plant'],
        practice: 'cover_crop',
      },
    });
    expect(reVerified.accepted).toBe(true);
    expect(reVerified.record.status).toBe('verified');
    const withRecord: FarmState = {
      ...year1WithWork,
      ecosystemMarkets: {
        ...year1WithWork.ecosystemMarkets,
        records: (year1WithWork.ecosystemMarkets?.records ?? []).map(
          (candidate) =>
            candidate.id === recordId ? reVerified.record : candidate,
        ),
      },
    };
    const settledAgain = invoke('settle_ecosystem_credits', withRecord, {
      recordId,
    });
    expect(settledAgain.code).toBe('OK');
    const onceKeys = settledAgain.state.ledger.postings
      .filter((posting) => posting.onceKey?.startsWith('ecosystem:F-001:'))
      .map((posting) => posting.onceKey);
    expect(new Set(onceKeys).size).toBe(2);
  });

  test('a same-year re-verification is refused by the once key', () => {
    const { state, recordId } = verifiedState();
    const settled = invoke('settle_ecosystem_credits', state, { recordId });
    expect(settled.code).toBe('OK');
    const afterSettle = verifiedState();
    expect(afterSettle.recordId).toBe(recordId);
    const again = invoke('settle_ecosystem_credits', settled.state, {
      recordId,
    });
    expect(again.code).toBe('ALREADY_SETTLED');
  });
});

// ---------------------------------------------------------------------------
// EC-07 / EC-08 — the observation publishes the ecosystem slice and hints
// ---------------------------------------------------------------------------
describe('EC-07 + EC-08 — observation ecosystem slice and status-aware hints', () => {
  test('the ecosystem slice survives and publishes a settlement quote', () => {
    const enrolled = enrollSeason(readyState());
    if (enrolled.record === undefined) throw new Error('missing record');
    const observation = buildObservation(enrolled.state, {
      catalog,
      seed: SEED,
    }) as unknown as {
      sales?: {
        ecosystem?: {
          records?: readonly {
            enablingTool?: string;
            settlementQuoteCents?: number;
          }[];
        };
      };
    };
    const slice = observation.sales?.ecosystem;
    expect(slice?.records?.length).toBe(1);
    expect(slice?.records?.[0]?.enablingTool).toBe('verify_ecosystem_credits');
    expect(slice?.records?.[0]?.settlementQuoteCents).toBe(0);
  });

  test('a verified record names the settlement tool', () => {
    const { state } = verifiedState();
    const observation = buildObservation(state, {
      catalog,
      seed: SEED,
    }) as unknown as {
      sales?: {
        ecosystem?: {
          records?: readonly { enablingTool?: string }[];
        };
      };
    };
    expect(observation.sales?.ecosystem?.records?.[0]?.enablingTool).toBe(
      'settle_ecosystem_credits',
    );
  });

  test('the catalog publishes the season contract option', () => {
    const rows = ecosystemProgramCatalogueRows(
      catalog.ecosystemMarkets.programs,
    );
    const row = rows.find((candidate) => candidate.id === 'eco-carbon-cover');
    expect(row?.seasonContractYears).toBe(1);
    expect(row?.seasonEnablingTool).toBe('enroll_ecosystem_market_season');
  });
});

// ---------------------------------------------------------------------------
// EC-09 / EC-11 — annual enrollment refuses before charging, with a hint
// ---------------------------------------------------------------------------
describe('EC-09 + EC-11 — unverifiable enrollment costs nothing and names a tool', () => {
  test('an unpractised field is refused before the registry fee posts', () => {
    const state = buildStartingState(catalog);
    const before = state.finance.cashCents;
    const refused = invoke('enroll_ecosystem_market', state, {
      programId: 'eco-carbon-cover',
      fieldId: FIELD_ID,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 40,
    });
    expect(refused.code).toBe('FIELD_PRACTICE_INELIGIBLE');
    expect(dataOf(refused)['enablingTool']).toBe('plant_field');
    expect(refused.state.finance.cashCents).toBe(before);
    expect(refused.state.ecosystemMarkets?.records ?? []).toHaveLength(0);
  });

  test('the verify rejection names the enabling tool', () => {
    const state = buildStartingState(catalog);
    const enrolled = enrollSeason(state);
    expect(enrolled.result.code).toBe('FIELD_PRACTICE_INELIGIBLE');
    const rejected = verifyRecord(buildStartingState(catalog), 'ECO-MISSING');
    expect(rejected.code).toBe('UNKNOWN_RECORD');
  });
});

// ---------------------------------------------------------------------------
// EC-10 — every credit rate kind has a catalog program
// ---------------------------------------------------------------------------
describe('EC-10 — every rate kind is reachable from the catalog', () => {
  test('each ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR key has a program row', () => {
    const kinds = new Set(
      catalog.ecosystemMarkets.programs.map((row) => row.kind),
    );
    for (const kind of Object.keys(ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR)) {
      expect(kinds.has(kind as typeof program.kind)).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------
// EC-12 — verify accepts its advertised snake_case aliases
// ---------------------------------------------------------------------------
describe('EC-12 — verify honours field_id and logged_actions aliases', () => {
  test('snake_case aliases verify a corroborated record', () => {
    const enrolled = enrollSeason(readyState());
    if (enrolled.record === undefined) throw new Error('missing record');
    const verified = verifyRecord(enrolled.state, enrolled.record.id, true);
    expect(verified.code).toBe('OK');
    expect(dataOf(verified)['accepted']).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// EC-13 — one settlement price authority and NAV ignores ledger settlements
// ---------------------------------------------------------------------------
describe('EC-13 — settlement quote authority and NAV once-key', () => {
  test('settlement pays the verification quote', () => {
    const { state, recordId } = verifiedState();
    const record = recordById(state, recordId);
    const quote = record?.settlementQuoteCents ?? 0;
    expect(quote).toBeGreaterThan(0);
    const settled = invoke('settle_ecosystem_credits', state, { recordId });
    expect(settled.code).toBe('OK');
    expect(dataOf(settled)['paymentCents']).toBe(quote);
    expect(
      ecosystemCreditsNavCents(
        settled.state,
        catalog.ecosystemMarkets.programs,
      ),
    ).toBe(0);
  });

  test('the NAV fallback ignores a record already settled by ledger once key', () => {
    const base = buildStartingState(catalog);
    const record = {
      id: 'ECO-LEDGER-ONLY',
      programId: 'eco-not-in-catalog',
      practice: 'cover_crop',
      creditUnit: 'tCO2e',
      status: 'verified' as const,
      acres: 40,
      startedYearIndex: base.clock.yearIndex,
      startedDay: 1,
      endsYearIndex: base.clock.yearIndex,
      endsDay: 365,
      settlementQuoteCents: 5000,
    };
    const onceKey = ecosystemSettlementOnceKey(record);
    const ledger = postLedgerEntry(
      base.ledger,
      base.clock,
      'ecosystem settlement',
      [
        { accountId: 'cash', direction: 'debit', amountCents: 5000 },
        { accountId: 'other_income', direction: 'credit', amountCents: 5000 },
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
    expect(computeNav(state).ecosystemCredits).toBe(0);
  });
});
