/**
 * Fixed-seed probe (post-fix) for the closed-period ledger integrity lens.
 *
 * Verifies the corrected contract:
 *  - a closed crop year is sealed in `ledger.closedYears` and rejects later
 *    postings with a typed domain PERIOD_CLOSED refusal (harness: false);
 *  - a mid-year manual `close_period` is refused and does not wedge end_phase;
 *  - the crop year closes automatically at year rollover after the Night pass;
 *  - the seal survives later postings and the observation/credit tools expose
 *    period status and the trial balance.
 *
 * Run:
 *   bun prompt_results/agent-extra-readiness/integrity/closed-period-ledger-integrity/probes/probe-closed-period.seed1.v2.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { clockAtTick } from '../../../../../src/farmbench/engine/clock.ts';
import { PHASES_PER_DAY } from '../../../../../src/farmbench/core/calendar.ts';
import { PeriodClosedError } from '../../../../../src/farmbench/core/errors.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
  closePeriod,
  createLedgerState,
  ledgerPeriodStatus,
  postLedgerEntry,
  trialBalanceCents,
} from '../../../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import { stateProbeAudit } from '../../../../../src/farmbench/engine/state/invariants.ts';
import { classifyToolError } from '../../../../../src/farmbench/tools/tool-codes.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

function dataOf(envelope: unknown): Record<string, unknown> {
  return ((envelope as { data?: unknown }).data ?? {}) as Record<string, unknown>;
}

const report: Record<string, unknown> = {};

// 1. Orientation: observation, finance and credit status expose ledger state.
const sheet0 = await invokeTool(session, 'get_balance_sheet', {});
const finance0 = await invokeTool(session, 'get_finance', {});
const credit0 = await invokeTool(session, 'get_credit_status', {});
const observation = buildObservation(session.run.state);
report.orientation = {
  balanceSheetOk: sheet0.ok,
  periodStatus: dataOf(sheet0)['periodStatus'] ?? null,
  recentPostingsCount: Array.isArray(dataOf(sheet0)['recentPostings'])
    ? (dataOf(sheet0)['recentPostings'] as unknown[]).length
    : null,
  financeHasLedger: 'ledger' in dataOf(finance0),
  creditHasPeriodStatus: 'periodStatus' in dataOf(credit0),
  creditHasTrialBalance: 'trialBalance' in dataOf(credit0),
  observationLedger: observation.ledger ?? null,
};

// 2. Live posting via public tool.
const sold = await invokeTool(session, 'sell_machine', {
  machineId: 'utility_tractor_75',
});
report.posting = {
  toolOk: sold.ok,
  postingsAfter: session.run.state.ledger.postings.length,
  cashAfter: accountBalanceCents(session.run.state.ledger, 'cash'),
  financeCashAfter: session.run.state.finance.cashCents,
  balanced: (() => {
    try {
      assertLedgerBalanced(session.run.state.ledger);
      return true;
    } catch {
      return false;
    }
  })(),
};

// 3. Trial balance parity.
const sheet1 = await invokeTool(session, 'get_balance_sheet', {});
report.trialBalance = {
  matchesEngine:
    JSON.stringify(dataOf(sheet1)['trialBalance']) ===
    JSON.stringify(trialBalanceCents(session.run.state.ledger)),
};

// 4. Mid-year close_period is a safe domain refusal and does not wedge end_phase.
const refused = await invokeTool(session, 'close_period', {});
const ticksBefore = session.run.state.clock.ticks;
const ended = await invokeTool(session, 'end_phase', {});
report.midYearClose = {
  closeOk: refused.ok,
  closeCode: (refused as { code?: string }).code,
  ledgerSealed: session.run.state.ledger.closed === true,
  endPhaseOk: ended.ok,
  ticksAfter: session.run.state.clock.ticks,
  ticksAdvanced: session.run.state.clock.ticks > ticksBefore,
};

// 5. Direct helper: same-year postings rejected, seal preserved, next year open.
const ledger = postLedgerEntry(
  createLedgerState(),
  { yearIndex: 0, day: 10, phase: 'morning', ticks: 40 },
  'Opening',
  [
    { accountId: 'cash', direction: 'debit', amountCents: 1_000 },
    { accountId: 'crop_sales', direction: 'credit', amountCents: 1_000 },
  ],
);
const closed = closePeriod(
  ledger,
  { yearIndex: 0, day: 365, phase: 'night', ticks: 1_459 },
  'Period close 0',
);
let sameYearError = '';
let sameYearClassified: unknown = null;
try {
  postLedgerEntry(
    closed,
    { yearIndex: 0, day: 365, phase: 'night', ticks: 1_459 },
    'late same year',
    [
      { accountId: 'cash', direction: 'debit', amountCents: 100 },
      { accountId: 'crop_sales', direction: 'credit', amountCents: 100 },
    ],
  );
} catch (error) {
  sameYearError = (error as Error).message;
  sameYearClassified = classifyToolError(error);
  sameYearClassified = {
    isPeriodClosedError: error instanceof PeriodClosedError,
    ...(sameYearClassified as Record<string, unknown>),
  };
}
const nextYear = postLedgerEntry(
  closed,
  { yearIndex: 1, day: 1, phase: 'morning', ticks: 1_460 },
  'next year',
  [
    { accountId: 'cash', direction: 'debit', amountCents: 500 },
    { accountId: 'crop_sales', direction: 'credit', amountCents: 500 },
  ],
);
report.seal = {
  closedYears: closed.closedYears ?? null,
  closedAtTick: closed.closedAtTick ?? null,
  sameYearError,
  sameYearClassified,
  nextYearAllowedCash: accountBalanceCents(nextYear, 'cash'),
  sealPreservedAfterNextYearPost:
    nextYear.closed === true &&
    nextYear.closedAtTick === closed.closedAtTick &&
    JSON.stringify(nextYear.closedYears) === JSON.stringify(closed.closedYears),
  statusYear0: ledgerPeriodStatus(nextYear, 0),
  statusYear1: ledgerPeriodStatus(nextYear, 1),
};

// 6. Year rollover closes the completed year through the public dispatcher.
// The final interactive phase is day 365 evening; end_phase cascades
// evening -> night -> next morning and the night pass seals the year.
const finalEvening = clockAtTick(365 * PHASES_PER_DAY - 2);
const rolledSession = createSession({
  ...run,
  state: { ...run.state, clock: finalEvening },
});
const advance = await invokeTool(rolledSession, 'end_phase', {});
const rolled = rolledSession.run.state;
const closeAfter = await invokeTool(rolledSession, 'close_period', {});
report.rollover = {
  advanceOk: advance.ok,
  advanceCode: (advance as { code?: string }).code,
  newYearIndex: rolled.clock.yearIndex,
  newPhase: rolled.clock.phase,
  closedYears: rolled.ledger.closedYears ?? null,
  year0Status: ledgerPeriodStatus(rolled.ledger, 0),
  year1Status: ledgerPeriodStatus(rolled.ledger, 1),
  postCloseAudit:
    stateProbeAudit(rolled).find((row) => row.family === 'post-close') ?? null,
  closeAfterRolloverCode: closeAfter.ok
    ? 'OK'
    : ((closeAfter as { code?: string }).code ?? null),
};

console.log(JSON.stringify(report, null, 2));
