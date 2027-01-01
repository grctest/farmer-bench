/**
 * Long-horizon cost probe for the hunting-lease-easement audit.
 *
 * Measures one `end_phase {wake_in_days: 1}` sleep through the dispatcher so
 * the per-day Night cost can be reported without running a 365-day season.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = process.argv[2] ?? '1';
const run = await createRun({ seed });
const session = createSession(run);
const days = Number(process.argv[3] ?? '1');
const started = Date.now();
const slept = await invokeTool(session, 'end_phase', { wake_in_days: days });
console.log(
  JSON.stringify({
    label: 'end_phase sleep cost',
    days,
    elapsedMs: Date.now() - started,
    msPerDay: Math.round((Date.now() - started) / days),
    code: slept.code,
    clock: session.run.state.clock,
  }),
);
