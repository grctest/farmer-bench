/**
 * Seed-1 365-day probe (labour + finance systems only).
 * Branch A: one unreviewed critical task assigned every morning -> every Night
 *           must fail closed and withhold the task's pay.
 * Branch B: the same task reviewed ok every morning -> every Night settles pay
 *           into wagesPayable and the finance close prices the overdue bill.
 */
import {
  createRun,
  endPhase,
} from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { createLaborSystem } from '../../../../../src/farmbench/engine/labor-system.ts';
import { createFinanceSystem } from '../../../../../src/farmbench/engine/finance-system.ts';
import { accountBalanceCents, assertLedgerBalanced } from '../../../../../src/farmbench/engine/ledger.ts';
import { computeNav } from '../../../../../src/farmbench/engine/scoring.ts';
import { stateHash } from '../../../../../src/farmbench/engine/facade.ts';

const systems = () => [createLaborSystem(), createFinanceSystem()];

const runBranch = async (review: boolean) => {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const hire = await invokeTool(session, 'hire_worker', { role: 'operator' });
  const workerId = (hire.data as { id: string }).id;
  let failedNotices = 0;
  let failedTasks = 0;
  let withheldTotal = 0;

  for (let day = 0; day < 365; day += 1) {
    const assigned = await invokeTool(session, 'assign_task', {
      kind: 'scouting_transect',
      workerId,
      hours: 2,
      instructionText: 'Walk the field transect and record pest pressure',
      stopRule: 'Stop if standing water or lightning',
      targetId: 'F-001',
    });
    const taskId = (assigned.data as { taskId: string }).taskId;
    if (review) {
      await invokeTool(session, 'verify_task', { taskId, outcome: 'ok' });
    }
    for (let phase = 0; phase < 4; phase += 1) {
      session.run = endPhase(session.run, systems(), undefined, { validate: false });
    }
    const state = session.run.state;
    const task = state.taskAssignments?.find((entry) => entry.id === taskId);
    if (task?.status === 'failed') failedTasks += 1;
    if (state.notices.some((notice) => notice.code === 'CRITICAL_TASK_REVIEW_FAILED' && notice.day === state.clock.day)) {
      failedNotices += 1;
    }
    withheldTotal = (state.labour?.workers ?? []).reduce(
      (total, worker) => total + (worker.withheldPayCents ?? 0),
      0,
    );
  }
  const state = session.run.state;
  assertLedgerBalanced(state.ledger);
  const nav = computeNav(state);
  return {
    review,
    clock: state.clock,
    failedTasks,
    nightsWithWithheldNotice: failedNotices,
    finalWithheldPayCents: withheldTotal,
    wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
    payrollOverdueDays: state.labour?.payrollOverdueDays ?? 0,
    payrollPenaltyAssessedCents: state.labour?.payrollPenaltyAssessedCents ?? 0,
    fines: accountBalanceCents(state.ledger, 'fines'),
    cash: accountBalanceCents(state.ledger, 'cash'),
    ledgerBalanced: true,
    navCents: nav.total,
    finalHash: stateHash(state),
  };
};

console.log('unreviewed critical (fail closed):', JSON.stringify(await runBranch(false)));
console.log('reviewed critical (payroll settles):', JSON.stringify(await runBranch(true)));
