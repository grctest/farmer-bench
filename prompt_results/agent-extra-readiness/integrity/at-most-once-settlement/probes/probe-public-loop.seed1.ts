/**
 * Fixed-seed probe for the at-most-once settlement farmer (prompt 05),
 * re-run after the implementation pass to confirm the public agent loop:
 *   completed work order -> season enrollment -> public verification ->
 *   in-season Night auto-settlement -> duplicate explicit settlement refused.
 * Fixtures: the plant work order is marked complete and the clock is moved to
 * the last day of the crop year; finance and ledger state are never patched.
 * Run: bun prompt_results/agent-extra-readiness/integrity/at-most-once-settlement/probes/probe-public-loop.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  ecosystemCreditsSettled,
  ecosystemRecordExpired,
  ecosystemSettlementOnceKey,
  expireEcosystemRecordsForState,
} from '../../../../../src/farmbench/engine/ecosystem-markets.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { advanceFinancialLifecycles } from '../../../../../src/farmbench/engine/financial-lifecycle.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../../../../src/farmbench/engine/ledger.ts';
import { recordCompletedWorkOrder } from '../../../../../src/farmbench/engine/operations-log.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';
const out: Record<string, unknown> = { seed: SEED };
const catalog = await loadCatalogBundle();
const run0 = await createRun({ seed: SEED, catalog });
const field = run0.state.fields[0];
const corn = catalog.crops.crops.find((crop) => crop.id === 'corn');
const rate = corn?.planting.seed_rates[0];
if (field === undefined || corn === undefined || rate === undefined) {
  throw new Error('missing field, corn crop or seed rate');
}
const seedUnits = Math.ceil(rate.quantity * field.acres);
const prepared: FarmState = {
  ...run0.state,
  clock: { ...run0.state.clock, day: 120, ticks: 119 * 4 },
  inventory: [
    ...run0.state.inventory,
    {
      id: 'L-TEST-SEED',
      productId: 'seed-corn',
      quantity: seedUnits,
      unit: rate.unit,
      valueCents: 500_000,
    },
  ],
};
const session = createSession({ ...run0, state: prepared });
const call = async (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args);

const snapshot = (state: FarmState = session.run.state) => ({
  day: state.clock.day,
  phase: state.clock.phase,
  yearIndex: state.clock.yearIndex,
  cashCents: state.finance.cashCents,
  ledgerCashCents: accountBalanceCents(state.ledger, 'cash'),
  otherIncomeCents: accountBalanceCents(state.ledger, 'other_income'),
  postingCount: state.ledger.postings.length,
  balanced: (() => {
    try {
      assertLedgerBalanced(state.ledger);
      return true;
    } catch {
      return false;
    }
  })(),
});

await call('configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operation: 'plant',
});
const planted = await call('plant_field', {
  fieldId: field.id,
  cropId: 'corn',
  seedUnits,
  machine_id: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operatorId: 'W-owner',
  trafficOverride: true,
});
const order = (session.run.state.workOrders ?? []).find(
  (candidate) => candidate.operation === 'plant',
);
if (order === undefined) throw new Error('missing plant work order');
const completedOrder = {
  ...order,
  status: 'complete' as const,
  lastProgressTick: session.run.state.clock.ticks,
};
const withAutoLog = recordCompletedWorkOrder(
  {
    ...session.run.state,
    workOrders: session.run.state.workOrders.map((candidate) =>
      candidate.id === completedOrder.id ? completedOrder : candidate,
    ),
  },
  completedOrder,
);
session.run = { ...session.run, state: withAutoLog };
const autoLog = (session.run.state.extendedSystems?.operationsLog ?? []).map(
  (entry) => ({
    action: entry.action,
    workOrderId: entry.workOrderId ?? null,
    filedByAgent: entry.filedByAgent,
  }),
);

const enrolled = await call('enroll_ecosystem_market_season', {
  programId: 'eco-carbon-cover',
  fieldId: field.id,
  cropId: 'corn',
  practice: 'cover_crop',
  acres: 40,
});
const record = (
  enrolled.data as
    | { record?: { id?: string; endsYearIndex?: number; endsDay?: number } }
    | undefined
)?.record;
const recordId = record?.id ?? '';
const verified = await call('verify_ecosystem_credits', {
  recordId,
  fieldId: field.id,
  loggedActions: ['plant'],
  practice: 'cover_crop',
});
const stateAfterVerify = session.run.state;
const verifiedRecord = (stateAfterVerify.ecosystemMarkets?.records ?? []).find(
  (item) => item.id === recordId,
);

const yearEndState: FarmState = {
  ...stateAfterVerify,
  clock: {
    ...stateAfterVerify.clock,
    yearIndex: 0,
    day: 365,
    phase: 'morning',
    ticks: 364 * 4,
  },
};
const beforeNight = snapshot(yearEndState);
const afterCompliance = expireEcosystemRecordsForState(
  yearEndState,
  yearEndState.clock,
);
const afterLifecycle = advanceFinancialLifecycles(
  afterCompliance,
  yearEndState.clock,
  {
    ecosystemPrograms: catalog.ecosystemMarkets?.programs ?? [],
  },
).state;
const onceKey =
  verifiedRecord === undefined
    ? ''
    : ecosystemSettlementOnceKey(verifiedRecord);
const settlementPostings = afterLifecycle.ledger.postings.filter(
  (posting) =>
    posting.onceKey === onceKey || /ecosystem credits/i.test(posting.memo),
);
const nightSession = createSession({ ...run0, state: afterLifecycle });
const explicitAfterAuto = await invokeTool(
  nightSession,
  'settle_ecosystem_credits',
  { recordId },
);
const finalRecord = (afterLifecycle.ecosystemMarkets?.records ?? []).find(
  (item) => item.id === recordId,
);

out.publicLoop = {
  plantCode: planted.code,
  autoLog,
  enrollCode: enrolled.code,
  enrollEndsYearIndex: record?.endsYearIndex ?? null,
  enrollEndsDay: record?.endsDay ?? null,
  verifyCode: verified.code,
  verifyAccepted:
    (verified.data as { accepted?: boolean } | undefined)?.accepted ?? null,
  verifiedRecordStatus: verifiedRecord?.status ?? null,
  verifiedCreditsIssued: verifiedRecord?.creditsIssued ?? null,
  verifiedSettlementQuoteCents: verifiedRecord?.settlementQuoteCents ?? null,
  expiredAtClockAfterVerify:
    verifiedRecord === undefined
      ? null
      : ecosystemRecordExpired(verifiedRecord, 0, 365),
  beforeNight,
  afterLifecycle: snapshot(afterLifecycle),
  cashDeltaCents: afterLifecycle.finance.cashCents - beforeNight.cashCents,
  otherIncomeDeltaCents:
    snapshot(afterLifecycle).otherIncomeCents - beforeNight.otherIncomeCents,
  settlementPostingCount: settlementPostings.length,
  settlementPostings: settlementPostings.map((posting) => ({
    id: posting.id,
    memo: posting.memo,
    onceKey: posting.onceKey ?? null,
    entries: posting.entries,
  })),
  settled:
    finalRecord === undefined ? null : ecosystemCreditsSettled(finalRecord),
  finalRecordNote: finalRecord?.note ?? null,
  finalRecordStatus: finalRecord?.status ?? null,
  explicitAfterAutoCode: explicitAfterAuto.code,
  explicitAfterAutoData: explicitAfterAuto.data,
  noticeIds: afterLifecycle.notices
    .filter((notice) => notice.id === `NOTICE-ECOSYSTEM-SETTLED-${recordId}`)
    .map((notice) => notice.id),
  balanced: snapshot(afterLifecycle).balanced,
};

console.log(JSON.stringify(out, null, 2));
