/**
 * Fixed-seed probe: wall-clock cost of a 30-day dispatcher sleep on the shipped
 * realism grid, used to show a full 365-day run is not a lightweight probe.
 * Run: bun prompt_results/agent-sales-readiness-v2/58-forage-seed-byproduct-farmer/probes/probe-sleep-timing.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';
const run = await createRun({ seed: SEED });
const session = createSession(run);
const start = performance.now();
await invokeTool(session, 'end_phase', { wake_in_days: 30, interrupt: 'none' });
const elapsed = performance.now() - start;
console.log(
  JSON.stringify({
    seed: SEED,
    dayAfterSleep: session.run.state.clock.day,
    elapsedMs: Math.round(elapsed),
    msPerDay: Math.round(elapsed / 30),
    extrapolated365DayMinutes: Math.round((elapsed / 30) * 365) / 60_000,
  }),
);
