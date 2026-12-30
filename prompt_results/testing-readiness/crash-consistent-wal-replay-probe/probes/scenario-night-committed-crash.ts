/**
 * Child scenario C: hard death immediately after the Night snapshot commits.
 *
 * Runs the Night tick and commits it through commitSessionPhase (the normal
 * ordering), then SIGKILLs before the following morning. Recovery must read
 * the committed Night snapshot and continue without re-posting its ledger rows.
 */
import { join } from 'node:path';
import { endPhase, stateHash } from '../../../../src/farmbench/engine/facade.ts';
import { commitSessionPhase } from '../../../../src/farmbench/runner/session-commit.ts';
import { advanceToTick, bootstrap, writeMarker } from './scenario-lib.ts';

const dir = process.argv[2];
if (dir === undefined) throw new Error('usage: scenario-night-committed-crash <dir>');

const { store, session } = await bootstrap(join(dir, 'run.sqlite'));
await advanceToTick(session, 2);
const completed = session.run.state.clock;
const nightRun = endPhase(
  session.run,
  session.systems,
  session.expectedSystems,
);
commitSessionPhase(
  session,
  completed.day,
  completed.phase,
  completed.ticks,
  { kind: 'phase_resolution', triggerTool: 'end_phase' },
  nightRun.state,
);
writeMarker(join(dir, 'crash-marker.json'), {
  committedTickBefore: completed.ticks,
  committedNightTick: nightRun.state.clock.ticks,
  committedNightPhase: nightRun.state.clock.phase,
  committedNightHash: stateHash(nightRun.state),
});
process.kill(process.pid, 'SIGKILL');
