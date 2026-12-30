/**
 * Seed-1 dispatcher probe: hire a hand, assign an unreviewed critical task,
 * and confirm what the agent can see before Night, what the Night pass does
 * (fail closed + withhold pay), and that a later verify_task releases the hold.
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

const hire = await invokeTool(session, 'hire_worker', { role: 'operator' });
const workerId = (hire.data as { id: string }).id;
const assigned = await invokeTool(session, 'assign_task', {
  kind: 'scouting_transect',
  workerId,
  hours: 2,
  instructionText: 'Walk the field transect and record pest pressure',
  stopRule: 'Stop if standing water or lightning',
  targetId: 'F-001',
});
const taskId = (assigned.data as { taskId: string }).taskId;
console.log('setup:', JSON.stringify({
  hireCode: hire.code, workerId, assignCode: assigned.code, taskId,
}));

const snapshot = (label: string) => {
  const state = session.run.state;
  const task = state.taskAssignments?.find((entry) => entry.id === taskId);
  const worker = state.labour?.workers.find((entry) => entry.id === workerId);
  console.log(label, JSON.stringify({
    clock: state.clock,
    phase: state.clock.phase,
    task: task && { status: task.status, reviewState: task.reviewState, day: task.day },
    worker: worker && {
      payAccruedCents: worker.payAccruedCents,
      withheldPayCents: worker.withheldPayCents ?? 0,
      lastSettledPayCents: worker.lastSettledPayCents ?? 0,
    },
    wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
    payrollOverdueDays: state.labour?.payrollOverdueDays ?? 0,
    reviewNotices: state.notices
      .filter((notice) => /TASK|CRITICAL_TASK_REVIEW_FAILED|PAYROLL/.test(notice.code))
      .map((notice) => `${notice.code}: ${notice.message}`),
  }));
};

snapshot('after assign:');
const obsBefore = await invokeTool(session, 'get_observation');
const readiness = (obsBefore.data as {
  readiness?: { delegationPolicies?: readonly { managerId: string; pendingCritical: number; projectedFailsClosed: number }[] };
  reviewBacklog?: unknown;
}).readiness;
console.log('observation before Night:', JSON.stringify({
  delegationPolicies: readiness?.delegationPolicies ?? null,
  reviewBacklog: (obsBefore.data as { reviewBacklog?: unknown }).reviewBacklog ?? null,
}));

for (let step = 0; step < 3; step += 1) {
  await invokeTool(session, 'end_phase');
}
snapshot('after first Night:');

const perf = await invokeTool(session, 'get_worker_performance', { workerId });
const perfData = perf.data as Record<string, unknown>;
console.log('performance:', JSON.stringify({
  failedReviewTaskIds: perfData['failedReviewTaskIds'],
  reviewWithheldCents: perfData['reviewWithheldCents'],
  delegationQuality: perfData['delegationQuality'],
  enablingTool: perfData['enablingTool'] ?? null,
}));

const endReflection = await invokeTool(session, 'end_day');
console.log('end_day:', endReflection.code);
const verified = await invokeTool(session, 'verify_task', { taskId, outcome: 'ok' });
console.log('verify_task:', verified.code, JSON.stringify(verified.data));
snapshot('after verify_task(ok):');
