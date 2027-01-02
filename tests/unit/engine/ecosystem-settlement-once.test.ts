/** At-most-once ecosystem credit settlement across the explicit tool and both Night passes. */
import { describe, expect, test } from 'bun:test';
import {
  ecosystemNavCents,
  ecosystemSettlementCents,
  ecosystemSettlementMarker,
  ecosystemSettlementOnceKey,
  expireEcosystemRecordsForState,
} from '../../../src/farmbench/engine/ecosystem-markets.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { advanceFinancialLifecycles } from '../../../src/farmbench/engine/financial-lifecycle.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import {
  fileOperationsLog,
  recordCompletedWorkOrder,
} from '../../../src/farmbench/engine/operations-log.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#ecosystem-settlement-once]]
interface ToolResult {
  readonly code: string;
  readonly state: FarmState;
  readonly data?: Record<string, unknown>;
}

function tool(
  name: string,
  state: FarmState,
  args: unknown,
  context: unknown,
): ToolResult {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`${name} is missing`);
  return definition.invoke(state, args, context as never) as ToolResult;
}

/**
 * Adds a persisted PASS third-party inspection outcome on a field so a
 * `third_party` catalog program can verify.
 */
function withThirdPartyClearance(
  state: FarmState,
  fieldId = 'F-001',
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
  } as unknown as WorkOrderState;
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

async function verifiedRecord(seed: string): Promise<{
  readonly run: Awaited<ReturnType<typeof createRun>>;
  readonly context: { readonly catalog: unknown; readonly seed: string };
  readonly state: FarmState;
  readonly recordId: string;
}> {
  const run = await createRun({ seed });
  const context = { catalog: run.catalog, seed: run.seed };
  const logged = fileOperationsLog(run.state, {
    action: 'plant',
    targetId: 'F-001',
    note: 'cover crop established',
  });
  if (!logged.ok) throw new TypeError('failed to file evidence');
  const enrolled = tool(
    'enroll_ecosystem_market',
    logged.state,
    {
      programId: 'eco-carbon-cover',
      fieldId: 'F-001',
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 40,
      measurementUncertaintyPct: 10,
    },
    context,
  );
  if (enrolled.code !== 'OK') throw new TypeError(enrolled.code);
  const recordId = (
    enrolled.data?.['record'] as { readonly id?: string } | undefined
  )?.id;
  if (recordId === undefined) throw new TypeError('missing ecosystem record');
  const verified = tool(
    'verify_ecosystem_credits',
    withThirdPartyClearance(enrolled.state),
    {
      recordId,
      fieldId: 'F-001',
      loggedActions: ['plant'],
      practice: 'cover_crop',
    },
    context,
  );
  if (verified.code !== 'OK') throw new TypeError(verified.code);
  return { run, context, state: verified.state, recordId };
}

function expiredNow(state: FarmState, recordId: string): FarmState {
  return {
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
}

function recordById(state: FarmState, recordId: string) {
  return (state.ecosystemMarkets?.records ?? []).find(
    (record) => record.id === recordId,
  );
}

function onceKeyPostings(state: FarmState, recordId: string) {
  const record = recordById(state, recordId);
  if (record === undefined) return [];
  return state.ledger.postings.filter(
    (posting) => posting.onceKey === ecosystemSettlementOnceKey(record),
  );
}

describe('ecosystem settlement at most once', () => {
  test('explicit settle then both Night passes posts once and keeps one marker', async () => {
    const { run, context, state, recordId } = await verifiedRecord(
      'ecosystem-settle-once',
    );
    const settled = tool(
      'settle_ecosystem_credits',
      state,
      { recordId },
      context,
    );
    expect(settled.code).toBe('OK');
    const marker = recordById(settled.state, recordId);
    expect(marker).toMatchObject({
      status: 'verified',
      note: 'credits settled',
      settledYearIndex: settled.state.clock.yearIndex,
      settledDay: settled.state.clock.day,
    });
    expect(onceKeyPostings(settled.state, recordId)).toHaveLength(1);
    const cashAfterSettle = settled.state.finance.cashCents;

    const expiring = expiredNow(settled.state, recordId);
    const afterCompliance = expireEcosystemRecordsForState(
      expiring,
      expiring.clock,
    );
    const afterLifecycle = advanceFinancialLifecycles(
      afterCompliance,
      expiring.clock,
      {
        ecosystemPrograms: run.catalog.ecosystemMarkets?.programs ?? [],
      },
    ).state;

    expect(onceKeyPostings(afterLifecycle, recordId)).toHaveLength(1);
    expect(afterLifecycle.finance.cashCents).toBe(cashAfterSettle);
    expect(recordById(afterLifecycle, recordId)).toMatchObject({
      status: 'expired',
      note: 'credits settled',
      settledYearIndex: marker?.settledYearIndex,
      settledDay: marker?.settledDay,
    });
    assertLedgerBalanced(afterLifecycle.ledger);
  });

  test('Night auto-settlement prices once and survives the second Night pass', async () => {
    const { run, state, recordId } = await verifiedRecord(
      'ecosystem-night-once',
    );
    const expiring = expiredNow(state, recordId);
    const quote = recordById(expiring, recordId)?.settlementQuoteCents;
    if (quote === undefined) throw new TypeError('missing settlement quote');

    const afterCompliance = expireEcosystemRecordsForState(
      expiring,
      expiring.clock,
    );
    expect(onceKeyPostings(afterCompliance, recordId)).toHaveLength(1);
    expect(afterCompliance.finance.cashCents - expiring.finance.cashCents).toBe(
      quote,
    );

    const afterLifecycle = advanceFinancialLifecycles(
      afterCompliance,
      expiring.clock,
      {
        ecosystemPrograms: run.catalog.ecosystemMarkets?.programs ?? [],
      },
    ).state;

    expect(onceKeyPostings(afterLifecycle, recordId)).toHaveLength(1);
    expect(afterLifecycle.finance.cashCents).toBe(
      afterCompliance.finance.cashCents,
    );
    expect(
      afterLifecycle.notices.filter(
        (notice) => notice.id === `NOTICE-ECOSYSTEM-SETTLED-${recordId}`,
      ),
    ).toHaveLength(1);
    assertLedgerBalanced(afterLifecycle.ledger);
  });

  test('status NAV excludes settled records and one helper prices both forms', async () => {
    const { run, state, recordId } = await verifiedRecord(
      'ecosystem-price-nav',
    );
    const record = recordById(state, recordId);
    if (record === undefined) throw new TypeError('missing ecosystem record');
    const program = run.catalog.ecosystemMarkets?.programs.find(
      (candidate) => candidate.id === record.programId,
    );
    if (program === undefined) throw new TypeError('missing programme');
    const quote = record.settlementQuoteCents;
    if (quote === undefined) throw new TypeError('missing settlement quote');

    expect(ecosystemSettlementCents(record)).toBe(quote);
    expect(ecosystemSettlementCents(record, program)).toBe(quote);
    expect(ecosystemNavCents(record, program)).toBeGreaterThan(0);
    expect(
      ecosystemNavCents(
        ecosystemSettlementMarker(record, state.clock),
        program,
      ),
    ).toBe(0);
  });
});

function completedFieldWork(
  state: FarmState,
  operation: WorkOrderState['operation'],
  acres: number,
): FarmState {
  const order = {
    id: `WO-${operation}-${acres}`,
    operation,
    fieldId: 'F-001',
    operatorId: 'W-OWNER',
    acres,
    status: 'complete',
    lastProgressTick: state.clock.ticks,
    createdTick: state.clock.ticks,
  } as unknown as WorkOrderState;
  return recordCompletedWorkOrder(
    { ...state, workOrders: [...state.workOrders, order] },
    order,
  );
}

describe('ecosystem public loop and in-season settlement', () => {
  test('completed field work enrolls, verifies and auto-settles in the season', async () => {
    const run = await createRun({ seed: 'ecosystem-public-loop' });
    const context = { catalog: run.catalog, seed: run.seed };
    const worked = completedFieldWork(run.state, 'plant', 40);
    const enrolled = tool(
      'enroll_ecosystem_market_season',
      worked,
      {
        programId: 'eco-carbon-cover',
        fieldId: 'F-001',
        cropId: 'corn',
        practice: 'cover_crop',
        acres: 40,
      },
      context,
    );
    expect(enrolled.code).toBe('OK');
    const record =
      (enrolled.data?.['record'] as
        | { id?: string; endsYearIndex?: number; endsDay?: number }
        | undefined) ?? {};
    if (record.id === undefined) throw new TypeError('missing record id');
    expect(record.endsYearIndex).toBe(enrolled.state.clock.yearIndex);
    expect(record.endsDay).toBe(365);

    const verified = tool(
      'verify_ecosystem_credits',
      withThirdPartyClearance(enrolled.state),
      {
        recordId: record.id,
        fieldId: 'F-001',
        loggedActions: ['plant'],
        practice: 'cover_crop',
      },
      context,
    );
    expect(verified.code).toBe('OK');

    // The season contract expires on the last day of the crop year, so the
    // Night auto-settlement path fires inside the 365-day horizon.
    const yearEnd = {
      ...verified.state,
      clock: { ...verified.state.clock, yearIndex: 0, day: 365 },
    };
    const quote = recordById(yearEnd, record.id)?.settlementQuoteCents;
    if (quote === undefined) throw new TypeError('missing settlement quote');
    const auto = expireEcosystemRecordsForState(yearEnd, yearEnd.clock);
    expect(auto.finance.cashCents - yearEnd.finance.cashCents).toBe(quote);
    expect(recordById(auto, record.id)).toMatchObject({
      status: 'expired',
      note: 'credits settled',
    });
    expect(onceKeyPostings(auto, record.id)).toHaveLength(1);
    assertLedgerBalanced(auto.ledger);

    const settleAfterExpiry = tool(
      'settle_ecosystem_credits',
      auto,
      { recordId: record.id },
      context,
    );
    expect(settleAfterExpiry.code).toBe('NOT_VERIFIED');
    expect(settleAfterExpiry.data).toMatchObject({
      status: 'expired',
      enablingTool: 'enroll_ecosystem_market_season',
    });
  });

  test('a smaller completed work order cannot certify a larger claim', async () => {
    const run = await createRun({ seed: 'ecosystem-coverage-gate' });
    const context = { catalog: run.catalog, seed: run.seed };
    const tokenWork = completedFieldWork(run.state, 'plant', 1);
    const refused = tool(
      'enroll_ecosystem_market_season',
      tokenWork,
      {
        programId: 'eco-carbon-cover',
        fieldId: 'F-001',
        cropId: 'corn',
        practice: 'cover_crop',
        acres: 40,
      },
      context,
    );
    expect(refused.code).toBe('FIELD_PRACTICE_INELIGIBLE');
    expect(refused.data?.['reasons']).toContain(
      'insufficient_practice_coverage:1_of_40',
    );
  });

  test('scoring fallback treats a typed-only settlement marker as settled', async () => {
    const run = await createRun({ seed: 'ecosystem-typed-marker' });
    const record = {
      id: 'ECO-FALLBACK',
      programId: 'eco-not-in-catalog',
      practice: 'cover_crop',
      creditUnit: 'tCO2e',
      status: 'verified',
      acres: 40,
      startedYearIndex: 0,
      startedDay: 1,
      endsYearIndex: 0,
      endsDay: 365,
      settlementQuoteCents: 5000,
      settledYearIndex: 0,
      settledDay: 2,
    };
    const state = {
      ...run.state,
      ecosystemMarkets: {
        ...run.state.ecosystemMarkets,
        records: [record],
      },
    } as unknown as FarmState;
    expect(computeNav(state).ecosystemCredits).toBe(0);
  });
});
