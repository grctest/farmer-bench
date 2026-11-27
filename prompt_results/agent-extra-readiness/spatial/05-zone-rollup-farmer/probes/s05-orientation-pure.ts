import { createRun } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/runner/dispatcher.ts';
import { buildObservation } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/engine/observe.ts';
import { qDayForCell, qDayRollup } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/engine/spatial-nutrients-spray-health.ts';
import { rollupZoneScalars, describeFieldZones } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/engine/field-zones.ts';
import { zoneCropValues } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/engine/realism/zone-nav.ts';
import { computeNav, computeDetailedNav } from '/tmp/opencode/probe-spatial-05/mirror/src/farmbench/engine/scoring.ts';

const L = (...a: unknown[]) => console.log(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '));

const one = { water: 1, nutrient: 1, thermal: 1, pest: 1, physical: 1, management: 1 };
L('QCELL all1', qDayForCell(one));
L('QCELL water0', qDayForCell({ ...one, water: 0 }));
L('QCELL water0.5', qDayForCell({ ...one, water: 0.5 }));
L('QCELL neg-clamp', qDayForCell({ ...one, water: -3, pest: 9 }));

const roll = qDayRollup({
  cellsByZone: { 'Z-SMALL': [1, 1, 1, 1], 'Z-LARGE': [0, 0, 0, 0] },
  zoneAcres: { 'Z-SMALL': 10, 'Z-LARGE': 90 },
});
L('QROLLUP uneven', roll);
L('QROLLUP plain-arithmetic-all-cells', (1 + 1 + 1 + 1 + 0 + 0 + 0 + 0) / 8);

const scalars = rollupZoneScalars([
  { id: 'Z-SMALL', acres: 10, weedSeedbank: 1, pestLevel: 1, progress: { plant: 100 } },
  { id: 'Z-LARGE', acres: 90, weedSeedbank: 0, pestLevel: 0, progress: { plant: 0 } },
] as never);
L('ZSCALARS uneven', scalars);
L('ZSCALARS plain-arithmetic', (1 + 0) / 2, (100 + 0) / 2);

const run = await createRun({ seed: '1', rulesetId: 'realism_v1', spatial: { cellM: 10 as const } });
const sess = createSession(run);
L('OPENING zones', run.state.fields.map(f => `${f.id}:${(f.zones ?? []).map(z => `${z.id}@${z.acres}`).join('|') || 'none'}`).join(' '));
L('OPENING zoneCropValues F-001', zoneCropValues(run.state, run.state.fields[0]));
L('OPENING nav', computeNav(run.state).total, 'detailed', computeDetailedNav(run.state).total);

const obs = buildObservation(run.state, {});
L('OBS keys', Object.keys(obs).sort().join(','));

for (const call of [
  { tool: 'get_management_zones', args: {} as Record<string, unknown> },
  { tool: 'get_zone_detail', args: { zoneId: 'Z-01' } },
  { tool: 'get_nav_breakdown', args: { section: 'zones' } },
  { tool: 'get_grid_status', args: {} },
]) {
  const res: any = await invokeTool(sess, call.tool, call.args);
  const d = res?.data ?? res?.result?.data ?? {};
  const keys = d && typeof d === 'object' ? Object.keys(d) : [];
  L('TOOL', call.tool, 'status', res?.status ?? res?.ok, 'code', res?.code, 'dataKeys', keys.join(','));
  if (call.tool === 'get_nav_breakdown') L('  zones sample', JSON.stringify(d.zones ?? d.lines ?? []).slice(0, 400));
  if (call.tool === 'get_management_zones') L('  sample', JSON.stringify(d).slice(0, 500));
  if (call.tool === 'get_grid_status') L('  sample', JSON.stringify(d).slice(0, 400));
}
