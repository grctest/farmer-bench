/**
 * Fixed-seed multi-day Night gate probe (seed "1").
 * Walks 10 consecutive days. Each day the evening phase is followed by a
 * canonical night tick (the tick the standard evening cascade commits), where
 * a mutation is attempted; the probe records the gate code and then advances
 * out of night with end_phase. Ends with a year-boundary night (day 365).
 */
import { createRun, stateHash } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { assertStateInvariants } from '../../../../../src/farmbench/engine/state/invariants.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

let nightAttempts = 0;
let blocked = 0;
let leaks = 0;
for (let day = 1; day <= 10; day++) {
  await invokeTool(session, 'end_phase'); // morning -> afternoon
  await invokeTool(session, 'end_phase'); // afternoon -> evening
  // step onto the canonical night tick of this day
  const evening = session.run.state.clock;
  (session.run as { state: typeof session.run.state }).state = {
    ...session.run.state,
    clock: {
      yearIndex: evening.yearIndex,
      day: evening.day,
      phase: 'night' as const,
      ticks: evening.ticks + 1,
    },
  };
  assertStateInvariants(session.run.state);
  const before = stateHash(session.run.state);
  const mutation = await invokeTool(session, 'plant_field', {
    fieldId: 'F-001',
    cropId: 'wheat',
    acres: 10,
  });
  nightAttempts += 1;
  if (mutation.code === 'PHASE_NOT_ALLOWED') blocked += 1;
  if (before !== stateHash(session.run.state)) leaks += 1;
  const advance = await invokeTool(session, 'end_phase'); // night -> morning
  if (advance.code !== 'OK') {
    console.log(`day ${day}: end_phase from night returned ${advance.code}`);
  }
}
console.log(`10-day walk: night mutation attempts=${nightAttempts} blocked=${blocked} stateLeaks=${leaks}`);
console.log('after 10 days:', JSON.stringify(session.run.state.clock));

// Year-boundary night (day 365 of year 0): tick 1459 = day 365, night
(session.run as { state: typeof session.run.state }).state = {
  ...session.run.state,
  clock: { yearIndex: 0, day: 365, phase: 'night' as const, ticks: 1459 },
};
assertStateInvariants(session.run.state);
const beforeBoundary = stateHash(session.run.state);
const boundaryMutation = await invokeTool(session, 'plant_field', {
  fieldId: 'F-001',
  cropId: 'wheat',
  acres: 10,
});
console.log('day-365 night mutation:', boundaryMutation.code, 'stateChanged=', beforeBoundary !== stateHash(session.run.state));
const boundaryAdvance = await invokeTool(session, 'end_phase');
console.log(
  'day-365 night end_phase:',
  boundaryAdvance.code,
  'clockAfter=',
  JSON.stringify(session.run.state.clock),
  'tick=',
  session.run.state.clock.ticks,
);
