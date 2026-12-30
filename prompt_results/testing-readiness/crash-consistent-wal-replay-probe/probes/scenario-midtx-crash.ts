/**
 * Child scenario B: hard death inside a phase-commit transaction.
 *
 * After a clean evening commit, opens an explicit SQLite transaction and
 * writes one partial day_log row for the Night pass, then SIGKILLs before
 * COMMIT. Reopening must show neither the partial row nor a partial snapshot.
 */
import { join } from 'node:path';
import { advanceToTick, bootstrap, writeMarker } from './scenario-lib.ts';
import { RUN_ID } from './scenario-lib.ts';

const dir = process.argv[2];
if (dir === undefined) throw new Error('usage: scenario-midtx-crash <dir>');

const { store, session } = await bootstrap(join(dir, 'run.sqlite'));
await advanceToTick(session, 2);
const committedTick = session.run.state.clock.ticks;

const db = store.db;
db.exec('BEGIN IMMEDIATE');
db.prepare(
  'INSERT INTO day_log (run_id, day, phase, tick, payload_json) VALUES (?, ?, ?, ?, ?)',
).run(RUN_ID, 1, 'night', 3, '{"kind":"partial-transaction"}');
writeMarker(join(dir, 'crash-marker.json'), {
  committedTick,
  insertedPartialDayLogTick: 3,
});
// Hard death before COMMIT: the transaction must roll back on recovery.
process.kill(process.pid, 'SIGKILL');
