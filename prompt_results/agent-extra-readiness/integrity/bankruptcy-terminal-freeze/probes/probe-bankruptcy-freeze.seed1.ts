/**
 * Fixed-seed (`seed: "1"`) probe for the bankruptcy terminal freeze audit.
 *
 * Drives a seed-1 session to the documented terminal trigger (`loan_default`),
 * then exercises the public dispatcher surface: settlement calls, read-only
 * tools, snapshot/observation/scoring consistency, and a caller-supplied
 * `completed` outcome. Also persists a terminal score through the run store.
 *
 * Run: bun prompt_results/agent-extra-readiness/integrity/bankruptcy-terminal-freeze/probes/probe-bankruptcy-freeze.seed1.ts
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  createRun,
  snapshot,
} from '../../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import {
  bankruptcyReason,
  forcedLiquidationNav,
  npcCapacityNavAdjustmentCents,
  scoreFarmRun,
} from '../../../../../src/farmbench/engine/scoring.ts';
import { navFor } from '../../../../../src/farmbench/engine/state/nav.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { openRunStore } from '../../../../../src/farmbench/persistence/run-store.ts';
import { clockAtTick } from '../../../../../src/farmbench/engine/clock.ts';

const SEED = '1';
const out: Record<string, unknown> = { seed: SEED };

// --- 1. Opening (solvent) seed-1 state -------------------------------------
const run = await createRun({ seed: SEED });
const opening = run.state;
out['opening'] = {
  day: opening.clock.day,
  phase: opening.clock.phase,
  cashCents: opening.finance.cashCents,
  debtCents: opening.finance.debtCents,
  bankruptcyReason: bankruptcyReason(opening),
};

// --- 2. Trigger the documented `loan_default` gate on the seed-1 state -----
// `insolventDays >= 3` is the invariant-valid documented trigger (the
// `loan_default` branch requires a matching persisted term loan).
const terminal: FarmState = {
  ...opening,
  finance: { ...opening.finance, insolventDays: 3 },
};

// Also prove the other three reason branches resolve in the same order.
const triggers = {
  loan_default: {
    ...opening,
    finance: { ...opening.finance, defaultedLoanId: 'probe-loan-1' },
  },
  payment_failure_cascade: {
    ...opening,
    finance: {
      ...opening.finance,
      mandatoryPaymentFailure: {
        kind: 'term_loan',
        yearIndex: 0,
        day: 1,
        amountCents: 1,
        shortfallCents: 1,
      },
    },
  },
  insolvent: terminal,
  persistent_negative_cash: {
    ...opening,
    finance: {
      ...opening.finance,
      cashCents: -200_001,
      debtCents: opening.finance.operatingLineCents,
      negativeCashDays: 5,
    },
  },
} as Record<string, FarmState>;
out['triggerReasons'] = Object.fromEntries(
  Object.entries(triggers).map(([name, state]) => [
    name,
    bankruptcyReason(state),
  ]),
);

// --- 3. Live session on the bankrupt seed-1 state ---------------------------
const session = createSession({ ...run, state: terminal });
const countPostings = (state: FarmState) => state.ledger.postings.length;

const blockedCalls: unknown[] = [];
const blockedTools = [
  'plant_field',
  'sell_spot',
  'repay_operating_line',
  'pay_payroll',
  'request_credit',
  'end_phase',
  'end_day',
  'get_advice',
];
for (const name of blockedTools) {
  const before = session.run.state;
  const cashBefore = before.finance.cashCents;
  const postingsBefore = countPostings(before);
  const result = await invokeTool(session, name, {});
  blockedCalls.push({
    tool: name,
    code: result.code,
    ok: result.ok,
    reason: (result.data as Record<string, unknown> | undefined)?.reason ?? null,
    stateIdentityUnchanged: session.run.state === before,
    cashDeltaCents: session.run.state.finance.cashCents - cashBefore,
    postingDelta: countPostings(session.run.state) - postingsBefore,
  });
}
out['blockedCalls'] = blockedCalls;

// --- 4. Terminal-safe reads on a fresh terminal session ---------------------
// A fresh session avoids the round budget consumed by the blocked-call probe
// above (blocked mutations still charge a round).
const readSession = createSession({ ...run, state: terminal });
const readCalls: unknown[] = [];
const readTools = [
  'get_observation',
  'get_insolvency_status',
  'get_credit_status',
  'get_lender_status',
  'get_nav_breakdown',
  'get_finance',
];
for (const name of readTools) {
  const before = readSession.run.state;
  const result = await invokeTool(readSession, name, {});
  const text = JSON.stringify(result.data ?? {});
  readCalls.push({
    tool: name,
    code: result.code,
    ok: result.ok,
    stateIdentityUnchanged: readSession.run.state === before,
    mentionsBankrupt: /bankrupt/i.test(text),
    mentionsInsolvent: /insolvent/i.test(text),
    mentionsBlocked: /blocked/i.test(text),
    mentionsForcedBasis: /forced/i.test(text),
  });
}
out['readCalls'] = readCalls;

// Sharp view of the insolvency status payload.
const status = await invokeTool(readSession, 'get_insolvency_status', {});
const statusData = (status.data ?? {}) as Record<string, unknown>;
out['insolvencyStatus'] = {
  code: status.code,
  insolvent: statusData['insolvent'],
  reason: statusData['reason'],
  advisoryOnly: statusData['advisoryOnly'],
  payoutCents: statusData['payoutCents'],
  recoveredCents: statusData['recoveredCents'],
  dischargedCents: statusData['dischargedCents'],
  remainingDebtCents: statusData['remainingDebtCents'],
  liquidationOrder: statusData['liquidationOrder'],
};

// Observation surface: does the normal read carry the reason / basis?
const observationTool = await invokeTool(readSession, 'get_observation', {});
const observationData = (observationTool.data ?? {}) as Record<string, unknown>;
const financeBlock = (observationData['finance'] ?? {}) as Record<
  string,
  unknown
>;
out['observationSurface'] = {
  navBasis: observationData['navBasis'] ?? null,
  financeNavCents: financeBlock['navCents'] ?? null,
  hasBankruptcyReason:
    'bankruptcyReason' in observationData ||
    'bankruptcyReason' in financeBlock,
  deadlineKinds: Array.isArray(observationData['deadlines'])
    ? (observationData['deadlines'] as unknown[])
        .map((row) => (row as Record<string, unknown>)['kind'])
    : [],
  deadlineIds: Array.isArray(observationData['deadlines'])
    ? (observationData['deadlines'] as unknown[])
        .map((row) => (row as Record<string, unknown>)['id'])
    : [],
};

// Does a fresh terminal session allow `reflect`, and does end_phase leak?
const reflectSession = createSession({ ...run, state: terminal });
const reflectResult = await invokeTool(reflectSession, 'reflect', {});
out['reflectOnTerminal'] = { code: reflectResult.code, ok: reflectResult.ok };

// --- 5. Snapshot vs scoring vs observation consistency ----------------------
const scoreWithCallerCompleted = scoreFarmRun(
  opening,
  terminal,
  'completed',
);
const scoreWithBankrupt = scoreFarmRun(opening, terminal, 'bankrupt');
const snap = snapshot({ ...run, state: terminal });
const observation = buildObservation(terminal, {});
const rawForced = forcedLiquidationNav(terminal);
const adjustment = npcCapacityNavAdjustmentCents(terminal, rawForced);
const forcedViaNavFor = navFor(terminal, 'forced');
const breakdownTool = await invokeTool(readSession, 'get_nav_breakdown', {});
const breakdownData = (breakdownTool.data ?? {}) as Record<string, unknown>;
const forcedSection = (breakdownData['forced'] ?? {}) as Record<
  string,
  unknown
>;

out['consistency'] = {
  callerCompletedOutcome: scoreWithCallerCompleted.outcome,
  bankruptOutcome: scoreWithBankrupt.outcome,
  callerCompletedUsesForcedTerminalBasis:
    scoreWithCallerCompleted.terminal.total ===
    scoreWithCallerCompleted.terminalBases?.forced.total,
  callerCompletedTerminalTotal:
    scoreWithCallerCompleted.terminal.total,
  scoreTerminalTotal: scoreWithBankrupt.terminal.total,
  snapshot: {
    navCents: snap.navCents,
    navBasis: snap.navBasis,
    equalsScoreTerminal: snap.navCents === scoreWithBankrupt.terminal.total,
  },
  observationFinanceNavCents: observation.finance.navCents,
  observationEqualsScore:
    observation.finance.navCents === scoreWithBankrupt.terminal.total,
  forcedNavViaNavFor: forcedViaNavFor.cents,
  forcedNavViaNavForEqualsScore:
    forcedViaNavFor.cents === scoreWithBankrupt.terminal.total,
  getNavBreakdownForcedTotalCents: forcedSection['totalCents'] ?? null,
  rawForcedNavCents: rawForced,
  npcCapacityAdjustmentCents: adjustment,
};

// --- 6. Persisted terminal score with caller override -----------------------
const dir = mkdtempSync(join(tmpdir(), 'farmbench-bankruptcy-probe-'));
const store = openRunStore(join(dir, 'run.sqlite'));
try {
  store.createRun(
    {
      runId: 'probe-run-1',
      seed: SEED,
      catalogHash: run.catalog.hash,
      createdAt: '2026-12-29T00:00:00.000Z',
      status: 'running',
    },
    opening,
  );
  store.commitPhase('probe-run-1', 1, 'morning', 0, {}, opening);
  store.commitPhase(
    'probe-run-1',
    1,
    'afternoon',
    1,
    {},
    { ...terminal, clock: clockAtTick(1) },
  );
  const persisted = store.scoreRunAtStop('probe-run-1', 'completed');
  const reread = store.readRunScore('probe-run-1');
  out['persistedScore'] = {
    requestedOutcome: 'completed',
    persistedOutcome: persisted.outcome,
    persistedTerminalTotal: persisted.terminal.total,
    retainedOutcome: reread?.outcome ?? null,
    retainedTerminalTotal: reread?.terminal.total ?? null,
    equalsLiveScore: persisted.terminal.total === scoreWithBankrupt.terminal.total,
  };
} finally {
  store.close();
  rmSync(dir, { recursive: true, force: true });
}

// --- 7. Tool list visible after bankruptcy ----------------------------------
out['availableToolsAfterBankruptcy'] = {
  count: availableTools(session).length,
  containsMutationPlantField: availableTools(session).includes('plant_field'),
  containsSellSpot: availableTools(session).includes('sell_spot'),
  containsGetInsolvencyStatus: availableTools(session).includes(
    'get_insolvency_status',
  ),
  containsEndPhase: availableTools(session).includes('end_phase'),
};

console.log(JSON.stringify(out, null, 2));
