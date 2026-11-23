/**
 * Four-phase-clock farmer — probe E: horizon enforcement on single-phase advance.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { absoluteRunDay } from '../../../../src/farmbench/core/calendar.ts';

const horizon = absoluteRunDay(0, 3);
const run = await createRun({ seed: '1' });
const session = createSession(run, undefined, undefined, {
  horizonEndAbsoluteDay: horizon,
});
const trace: Array<{ tool: string; code: string; ticks: number; day: number; phase: string }> = [];
for (let i = 0; i < 14; i += 1) {
  const name = session.reflectionPhase ? 'end_day' : 'end_phase';
  const r = await invokeTool(session, name, {});
  trace.push({
    tool: name,
    code: r.code,
    ticks: session.run.state.clock.ticks,
    day: session.run.state.clock.day,
    phase: session.run.state.clock.phase,
  });
}
console.log(
  JSON.stringify(
    {
      seed: '1',
      horizonEndAbsoluteDay: horizon,
      expectedLastDay: 3,
      trace,
      finalTicks: session.run.state.clock.ticks,
      exceededHorizon: session.run.state.clock.day > 3,
    },
    null,
    2,
  ),
);
