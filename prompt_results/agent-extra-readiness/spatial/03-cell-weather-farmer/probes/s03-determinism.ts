import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import { advanceSessionPhase } from '/workspace/farmer-bench/src/farmbench/runner/phase-advance.ts';

const L = (...a: unknown[]) => console.log(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '));
async function snapshotAtDay20() {
  const run0 = await createRun({ seed: '1', rulesetId: 'realism_v1', spatial: { cellM: 10 as const } });
  const sess: any = createSession(run0); sess.run = run0;
  let run: any = run0;
  for (let i = 0; i < 80; i++) run = advanceSessionPhase(sess, run, 'end_phase');
  sess.run = run;
  const r: any = await invokeTool(sess, 'get_grid_status', { fieldId: run.state.fields[0].id });
  const live = (r.data as any).grids[0].liveGrid;
  return { day: run.state.clock.day, checksum: live.checksum, moisture: live.moistureMm, zone: live.zoneMoistureMm };
}
const a = await snapshotAtDay20();
const b = await snapshotAtDay20();
L('RUN A', JSON.stringify(a));
L('RUN B', JSON.stringify(b));
L('IDENTICAL', JSON.stringify(a) === JSON.stringify(b));
