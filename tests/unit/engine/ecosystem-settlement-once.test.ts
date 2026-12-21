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
import { fileOperationsLog } from '../../../src/farmbench/engine/operations-log.ts';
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

async function verifiedRecord(seed: string): Promise<{
  readonly run: Awaited<ReturnType<typeof createRun>>;
  readonly context: { readonly catalog: unknown; readonly seed: string };
  readonly state: FarmState;
  readonly recordId: string;
}> {
  const run = await createRun({ seed });
  const context = { catalog: run.catalog, seed: run.seed };
  const enrolled = tool(
    'enroll_ecosystem_market',
    run.state,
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
  const logged = fileOperationsLog(enrolled.state, {
    action: 'plant',
    targetId: 'F-001',
    note: 'cover crop established',
  });
  if (!logged.ok) throw new TypeError('failed to file evidence');
  const verified = tool(
    'verify_ecosystem_credits',
    logged.state,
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
