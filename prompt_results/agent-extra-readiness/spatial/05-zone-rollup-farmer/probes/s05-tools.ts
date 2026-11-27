import { createRun } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/runner/dispatcher.ts';
import { advanceSessionPhase } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/runner/phase-advance.ts';
import { buildObservation } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/engine/observe.ts';

const L = (...a: unknown[]) => console.log(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '));
let run: any = await createRun({ seed: '1', rulesetId: 'realism_v1', spatial: { cellM: 10 as const } });
const f0: any = run.state.fields[0];
run = { ...run, state: { ...run.state, fields: run.state.fields.map((f: any) => f.id === f0.id ? {
  ...f, zones: [{ ...f0.zones[0], id: 'Z-SMALL', acres: 4 }, { ...f0.zones[0], id: 'Z-LARGE', acres: 36 }],
  zoneSoils: { 'Z-SMALL': f.zoneSoils?.['Z-01'], 'Z-LARGE': f.zoneSoils?.['Z-01'] },
} : f) } };
const sess: any = createSession(run); sess.run = run;
for (const zoneId of ['Z-SMALL', 'Z-LARGE']) {
  await invokeTool(sess, 'plant_field', { field_id: 'F-001', crop: 'corn', seed_units: 1340400, zoneId, zoneAcres: zoneId === 'Z-SMALL' ? 4 : 36 });
  run = sess.run;
}
for (let i = 0; i < 120; i++) run = advanceSessionPhase(sess, run, 'end_phase');
const o: any = buildObservation(run.state, {});
L('OBS fields[0]', JSON.stringify(o.fields[0]).slice(0, 700));
for (const call of [
  { tool: 'get_field_status', args: { fieldId: 'F-001' } },
  { tool: 'get_nav_breakdown', args: { section: 'all' } },
  { tool: 'get_grid_status', args: {} },
  { tool: 'get_management_zones', args: {} },
]) {
  const r: any = await invokeTool(sess, call.tool, call.args);
  const txt = JSON.stringify(r?.data ?? {});
  L('TOOL', call.tool, 'code', r?.code, 'qDay?', /qday/i.test(txt), 'scalars?', /scalars/i.test(txt), 'bytes', txt.length);
  L('  head', txt.slice(0, 420));
}
