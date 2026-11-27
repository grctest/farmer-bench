import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import { advanceSessionPhase } from '/workspace/farmer-bench/src/farmbench/runner/phase-advance.ts';
import { lastGridTickStats } from '/workspace/farmer-bench/src/farmbench/engine/spatial/grid-tick.ts';

const L = (...a: unknown[]) => console.log(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '));
for (const withZone of [false, true]) {
  const run0 = await createRun({ seed: '1', rulesetId: 'realism_v1', spatial: { cellM: 10 as const } });
  const sess: any = createSession(run0); sess.run = run0;
  const f0: any = run0.state.fields[0];
  const args: Record<string, unknown> = { field_id: f0.id, crop: 'corn', seed_units: 1340400, operator: 'W-owner' };
  if (withZone) { args['zoneId'] = f0.zones[0].id; args['zoneAcres'] = f0.zones[0].acres; }
  const r: any = await invokeTool(sess, 'plant_field', args);
  let run: any = sess.run;
  for (let i = 0; i < 8; i++) run = advanceSessionPhase(sess, run, 'end_phase');
  sess.run = run;
  const f: any = run.state.fields[0];
  L('zoneArg', withZone, 'plantCode', r.code, 'fieldCropStand', f.cropStand !== undefined, 'fieldKeys', Object.keys(f).filter(k => /crop|zone|stand/i.test(k)).join(','));
  L('  zone crop', JSON.stringify((f.zones ?? []).map((z: any) => ({ id: z.id, crop: z.cropStand?.cropId ?? null }))));
  const st = lastGridTickStats().find(s => s.fieldId === f.id);
  L('  stats at night', JSON.stringify(st && { phase: st.phase, qDayByZone: st.qDayByZone, nutrientQByZone: st.nutrientQByZone, fieldQDay: st.fieldQDay }));
}
