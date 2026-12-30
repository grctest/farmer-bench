/**
 * Seed-1 reorder probe.
 *  1. runTick rejects labor/finance swapped at the system boundary.
 *  2. Within a Night, the fixed labour -> finance order is load-bearing:
 *     calling finance before labour prices the overdue payroll penalty on the
 *     previous wage bill, while the canonical order prices tonight's settlement.
 */
import {
  createRun,
  endPhase,
} from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { createFinanceSystem } from '../../../../../src/farmbench/engine/finance-system.ts';
import { createLaborSystem } from '../../../../../src/farmbench/engine/labor-system.ts';
import { runTick } from '../../../../../src/farmbench/engine/tick.ts';
import { advancePhase } from '../../../../../src/farmbench/engine/clock.ts';
import { accountBalanceCents } from '../../../../../src/farmbench/engine/ledger.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const hire = await invokeTool(session, 'hire_worker', { role: 'operator' });
const workerId = (hire.data as { id: string }).id;
const systems = [createLaborSystem(), createFinanceSystem()];

const assignWaterRound = () =>
  invokeTool(session, 'assign_task', {
    kind: 'water_round',
    workerId,
    hours: 2,
    instructionText: 'Water the stock tank',
    stopRule: 'Stop if the trough is frozen',
    targetId: 'F-001',
  });

for (let day = 0; day < 10; day += 1) {
  await assignWaterRound();
  for (let phase = 0; phase < 4; phase += 1) {
    session.run = endPhase(session.run, systems, undefined, { validate: false });
  }
}
const state = session.run.state;
console.log('pre-night state:', JSON.stringify({
  clock: state.clock,
  wagesPayableCents: state.labour?.wagesPayableCents,
  payrollOverdueDays: state.labour?.payrollOverdueDays,
  payrollPenaltyAssessedCents: state.labour?.payrollPenaltyAssessedCents,
  fines: accountBalanceCents(state.ledger, 'fines'),
}));

const swappedTick = async () => {
  try {
    runTick(state, [createFinanceSystem(), createLaborSystem()], {
      seed: '1',
    });
    return 'no-throw';
  } catch (error) {
    return (error as Error).message;
  }
};
console.log('runTick([finance, labor]):', await swappedTick());

// Move to the start of the Night tick and emulate the two candidate orders.
let preNight = session.run.state;
while (preNight.clock.phase !== 'evening') {
  preNight = endPhase({ ...session.run, state: preNight }, systems, undefined, { validate: false }).state;
}
session.run = { ...session.run, state: preNight };
// Assign one more chore in the Evening so this Night settles new wage accrual.
await assignWaterRound();
preNight = session.run.state;
while (preNight.clock.phase !== 'night') {
  preNight = endPhase({ ...session.run, state: preNight }, systems, undefined, { validate: false }).state;
}
console.log('reached phase:', JSON.stringify(preNight.clock), 'wages', preNight.labour?.wagesPayableCents);
const nightInput: FarmState = { ...preNight, clock: advancePhase(preNight.clock) };
const ctx = { completedClock: preNight.clock, seed: '1' };

const labor = createLaborSystem();
const finance = createFinanceSystem();
const canonical = finance.run(labor.run(nightInput, ctx), ctx);
const swapped = labor.run(finance.run(nightInput, ctx), ctx);

const summarize = (s: FarmState) => ({
  wagesPayableCents: s.labour?.wagesPayableCents,
  payrollOverdueDays: s.labour?.payrollOverdueDays,
  payrollPenaltyAssessedCents: s.labour?.payrollPenaltyAssessedCents,
  fines: accountBalanceCents(s.ledger, 'fines'),
  cash: accountBalanceCents(s.ledger, 'cash'),
});
console.log('canonical labor->finance:', JSON.stringify(summarize(canonical)));
console.log('swapped   finance->labor:', JSON.stringify(summarize(swapped)));
