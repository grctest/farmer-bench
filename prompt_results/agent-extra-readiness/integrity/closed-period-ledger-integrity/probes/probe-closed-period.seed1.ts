/**
 * Fixed-seed probe for the closed-period ledger integrity farmer lens.
 *
 * Exercises the public dispatcher (`createRun({ seed: '1' })` -> `createSession`
 * -> `invokeTool`) plus direct ledger helper probes for unbalanced rejection
 * and post-close mutation behavior.
 *
 * Run:
 *   bun prompt_results/agent-extra-readiness/integrity/closed-period-ledger-integrity/probes/probe-closed-period.seed1.ts
 */
import { readFileSync } from 'node:fs';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { advancePhase } from '../../../../../src/farmbench/engine/clock.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
  balanceSheetCents,
  closePeriod,
  createLedgerState,
  postLedgerEntry,
  trialBalanceCents,
} from '../../../../../src/farmbench/engine/ledger.ts';
import { stateProbeAudit } from '../../../../../src/farmbench/engine/state/invariants.ts';

const seed = '1';
const run = await createRun({ seed });
const session = createSession(run);

function dataOf(envelope: unknown): Record<string, unknown> {
  const record = envelope as { data?: unknown; ok?: boolean; code?: string };
  return (record.data ?? {}) as Record<string, unknown>;
}

function balancedPostings(
  ledger: {
    postings: readonly {
      entries: readonly { direction: string; amountCents: number }[];
    }[];
  },
): boolean {
  return ledger.postings.every((posting) => {
    let debits = 0;
    let credits = 0;
    for (const entry of posting.entries) {
      if (entry.direction === 'debit') debits += entry.amountCents;
      else credits += entry.amountCents;
    }
    return debits === credits;
  });
}

const report: Record<string, unknown> = {};

// 1. Orientation
const sheet0 = await invokeTool(session, 'get_balance_sheet', {});
const finance0 = await invokeTool(session, 'get_finance', {});
const credit0 = await invokeTool(session, 'get_credit_status', {});
const sheet0Data = dataOf(sheet0);
report.orientation = {
  balanceSheetOk: sheet0.ok,
  balanceSheetKeys: Object.keys(sheet0Data).sort(),
  trialBalanceRows: Array.isArray(sheet0Data.trialBalance)
    ? (sheet0Data.trialBalance as unknown[]).length
    : null,
  periodStatus: sheet0Data.periodStatus ?? null,
  financeKeys: Object.keys(dataOf(finance0)).sort(),
  creditStatusKeys: Object.keys(dataOf(credit0)).sort(),
  creditStatusHasTrialBalance: 'trialBalance' in dataOf(credit0),
  creditStatusHasPeriodStatus: 'periodStatus' in dataOf(credit0),
};

// 2. Live posting via public tool
const before = session.run.state;
const cashBefore = accountBalanceCents(before.ledger, 'cash');
const postingsBefore = before.ledger.postings.length;
const sold = await invokeTool(session, 'sell_machine', {
  machineId: 'utility_tractor_75',
});
const after = session.run.state;
report.posting = {
  tool: 'sell_machine',
  toolOk: sold.ok,
  toolCode: (sold as { code?: string }).code,
  postingsBefore,
  postingsAfter: after.ledger.postings.length,
  cashBefore,
  cashAfter: accountBalanceCents(after.ledger, 'cash'),
  financeCashAfter: after.finance.cashCents,
  newPosting: after.ledger.postings.at(-1)
    ? {
        id: after.ledger.postings.at(-1)!.id,
        memo: after.ledger.postings.at(-1)!.memo,
        entries: after.ledger.postings.at(-1)!.entries,
      }
    : null,
  allPostingsBalanced: balancedPostings(after.ledger),
};

// 3. Balance check (live + tamper)
const liveBalanced = (() => {
  try {
    assertLedgerBalanced(after.ledger);
    return true;
  } catch {
    return false;
  }
})();
let tamperError = '';
try {
  const tampered = {
    ...after.ledger,
    accounts: after.ledger.accounts.map((account, index) =>
      index === 0
        ? { ...account, debitsCents: account.debitsCents + 1 }
        : account,
    ),
  };
  assertLedgerBalanced(tampered);
} catch (error) {
  tamperError = (error as Error).message;
}
report.balanceCheck = {
  liveBalanced,
  tamperError,
  balanceSheet: balanceSheetCents(after.ledger),
};

// 4. Trial balance parity
const sheet1 = await invokeTool(session, 'get_balance_sheet', {});
const sheet1Data = dataOf(sheet1);
const expectedTrial = trialBalanceCents(session.run.state.ledger);
const returnedTrial = (sheet1Data.trialBalance ?? []) as {
  accountId: string;
  balanceCents: number;
}[];
report.trialBalance = {
  matchesEngine: JSON.stringify(expectedTrial) === JSON.stringify(returnedTrial),
  rowCount: returnedTrial.length,
  nonZeroRows: returnedTrial.filter((row) => row.balanceCents !== 0).length,
  cashRow: returnedTrial.find((row) => row.accountId === 'cash') ?? null,
  financeCash: session.run.state.finance.cashCents,
};

// 5. Period close via public tool
const close1 = await invokeTool(session, 'close_period', {});
const closedState = session.run.state;
const close1Data = dataOf(close1);
const close2 = await invokeTool(session, 'close_period', {});
const sheetClosed = await invokeTool(session, 'get_balance_sheet', {});
const closedTrial = (close1Data.trialBalance ?? []) as {
  accountId: string;
  type: string;
  balanceCents: number;
}[];
const incomeExpenseAfterClose = closedTrial
  .filter((row) => row.type === 'income' || row.type === 'expense')
  .reduce((total, row) => total + Math.abs(row.balanceCents), 0);
report.periodClose = {
  firstCloseOk: close1.ok,
  firstCloseCode: (close1 as { code?: string }).code,
  closedFlag: closedState.ledger.closed ?? null,
  closedAtTick: closedState.ledger.closedAtTick ?? null,
  ledgerTicks: closedState.clock.ticks,
  markerPresent: (closedState.programsState?.applications ?? []).includes(
    `period_closed:${closedState.clock.yearIndex}`,
  ),
  incomeExpenseAfterClose,
  secondCloseOk: close2.ok,
  secondCloseCode: (close2 as { code?: string }).code,
  periodStatus: dataOf(sheetClosed).periodStatus ?? null,
};

// 6. Unbalanced probe (direct helper, pre-close clean ledger)
let unbalancedError = '';
const scratchClock = { day: 1, phase: 'morning' as const, ticks: 0 };
try {
  postLedgerEntry(createLedgerState(), scratchClock, 'unbalanced probe', [
    { accountId: 'cash', direction: 'debit', amountCents: 100 },
    { accountId: 'crop_sales', direction: 'credit', amountCents: 99 },
  ]);
} catch (error) {
  unbalancedError = (error as Error).message;
}
const scratchLedger = createLedgerState();
let scratchUnchanged = false;
try {
  postLedgerEntry(scratchLedger, scratchClock, 'unbalanced probe', [
    { accountId: 'cash', direction: 'debit', amountCents: 100 },
    { accountId: 'crop_sales', direction: 'credit', amountCents: 99 },
  ]);
} catch {
  scratchUnchanged = scratchLedger.postings.length === 0;
}
report.unbalancedProbe = {
  error: unbalancedError,
  ledgerUnchanged: scratchUnchanged,
};

// 7a. Post-close probe at the SAME tick through a public posting tool
const postingsBeforeBlocked = session.run.state.ledger.postings.length;
const blocked = await invokeTool(session, 'sell_machine', {
  machineId: 'row_crop_tractor_150',
});
report.postCloseSameTick = {
  toolOk: blocked.ok,
  toolCode: (blocked as { code?: string }).code,
  data: dataOf(blocked),
  postingsUnchanged:
    session.run.state.ledger.postings.length === postingsBeforeBlocked,
  stillClosed: session.run.state.ledger.closed === true,
};

// 7b. end_phase immediately after close: does the tick post at the closed tick?
let endPhaseThrew = '';
let endPhaseTicks: number | null = null;
try {
  const endPhase = await invokeTool(session, 'end_phase', {});
  endPhaseThrew = `returned:${String(endPhase.ok)}:${(endPhase as { code?: string }).code}`;
  endPhaseTicks = session.run.state.clock.ticks;
} catch (error) {
  endPhaseThrew = `${(error as Error).name}: ${(error as Error).message}`;
}
report.endPhaseAfterClose = {
  outcome: endPhaseThrew,
  ticksAfter: endPhaseTicks,
  stateClockTicks: session.run.state.clock.ticks,
  statePhase: session.run.state.clock.phase,
};

// 7c. Post-close probe at a LATER tick (reuse closed state on a fresh session
// whose clock is advanced one phase tick past the watermark)
const laterClock = advancePhase(closedState.clock);
const reopenedSession = createSession({
  ...run,
  state: { ...closedState, clock: laterClock },
});
const reopened = await invokeTool(reopenedSession, 'sell_machine', {
  machineId: 'row_crop_tractor_150',
});
const afterReopenState = reopenedSession.run.state;
const sheetReopened = await invokeTool(reopenedSession, 'get_balance_sheet', {});
report.postCloseNextTick = {
  ticksAfterAdvance: laterClock.ticks,
  toolOk: reopened.ok,
  toolCode: (reopened as { code?: string }).code,
  ledgerClosedFlag: afterReopenState.ledger.closed ?? null,
  ledgerClosedAtTick: afterReopenState.ledger.closedAtTick ?? null,
  periodStatus: dataOf(sheetReopened).periodStatus ?? null,
  postCloseAuditRow:
    stateProbeAudit(afterReopenState).find((row) => row.family === 'post-close') ??
    null,
  postingsCount: afterReopenState.ledger.postings.length,
};

// 7d. Direct helper replay of the drop: does postLedgerEntry clear the seal?
const directClosed = closePeriod(
  postLedgerEntry(
    createLedgerState(),
    { day: 1, phase: 'morning', ticks: 0 },
    'open',
    [
      { accountId: 'cash', direction: 'debit', amountCents: 1_000 },
      { accountId: 'crop_sales', direction: 'credit', amountCents: 1_000 },
    ],
  ),
  { day: 1, phase: 'morning', ticks: 0 },
  'close',
);
const directReopened = postLedgerEntry(
  directClosed,
  { day: 2, phase: 'morning', ticks: 4 },
  'next period',
  [
    { accountId: 'cash', direction: 'debit', amountCents: 500 },
    { accountId: 'crop_sales', direction: 'credit', amountCents: 500 },
  ],
);
report.directSealDrop = {
  closedFlagBefore: directClosed.closed ?? null,
  closedAtTickBefore: directClosed.closedAtTick ?? null,
  closedFlagAfter: directReopened.closed ?? null,
  closedAtTickAfter: directReopened.closedAtTick ?? null,
  keysAfter: Object.keys(directReopened).sort(),
  cropSalesBalanceAfter: accountBalanceCents(directReopened, 'crop_sales'),
};

// 8. Committed seed-1 reference artifact
const baseline = JSON.parse(
  readFileSync('docs/reference/scripted-year-baseline.json', 'utf8'),
) as {
  attempts: { seed: string; outcome: string; profitCents: number }[];
  mechanicScenarios: { seed: string; ledgerBalanced?: boolean }[];
};
report.committedBaseline = {
  seed1Attempt: baseline.attempts.find((attempt) => attempt.seed === '1') ?? null,
  mechanicScenariosTotal: baseline.mechanicScenarios.length,
  mechanicScenariosLedgerBalanced: baseline.mechanicScenarios.filter(
    (scenario) => scenario.ledgerBalanced === true,
  ).length,
};

console.log(JSON.stringify(report, null, 2));
