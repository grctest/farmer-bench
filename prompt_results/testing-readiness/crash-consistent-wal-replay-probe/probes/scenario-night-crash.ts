/**
 * Child scenario A: hard process death in the middle of a Night pass.
 *
 * Advances so the last committed snapshot is evening (tick 2), runs the Night
 * tick in memory (the mutation the replay probe checks), then SIGKILLs the
 * process before any commit transaction can run.
 */
import { join } from 'node:path';
import { stateHash } from '../../../../src/farmbench/engine/facade.ts';
import {
  advanceToTick,
  bootstrap,
  computeNightInMemory,
  writeMarker,
} from './scenario-lib.ts';

const dir = process.argv[2];
if (dir === undefined) throw new Error('usage: scenario-night-crash <dir>');

const { store, session } = await bootstrap(join(dir, 'run.sqlite'));
await advanceToTick(session, 2);
const committedTick = session.run.state.clock.ticks;
const committedHash = stateHash(session.run.state);
const nightRun = computeNightInMemory(session);
writeMarker(join(dir, 'crash-marker.json'), {
  committedTick,
  committedPhase: session.run.state.clock.phase,
  committedHash,
  inMemoryNightTick: nightRun.state.clock.ticks,
  inMemoryNightPhase: nightRun.state.clock.phase,
  inMemoryNightHash: stateHash(nightRun.state),
});
// Hard death: no transaction, no cleanup, no graceful close.
process.kill(process.pid, 'SIGKILL');
