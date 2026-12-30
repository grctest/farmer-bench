/**
 * Seed-1 probe: are the paged zone/grid/herd readers and zone alert tool
 * exposed, registered and callable from a fixed-seed dispatch session?
 * Run: bun prompt_results/agent-extra-readiness/observability/zone-observability-farmer/probes/probe-01-tool-exposure.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { availableToolsForState } from '../../../../../src/farmbench/tools/registry.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);
const st: any = session.run.state;

const names = (availableToolsForState(st, session.run.state.clock.phase) as readonly any[]).map((t: any) => t.name);
const wanted = ['get_zone_detail', 'get_grid_status', 'get_zone_alerts', 'get_herd_status', 'get_nav_breakdown'];
const exported = ['get_zone_detail', 'get_grid_status', 'get_zone_alerts', 'get_herd_status', 'get_nav_breakdown'].map((n) => ({
  name: n,
  available: names.includes(n),
}));

const firstField = st.fields[0];
const firstZone = firstField?.zones?.[0];
const calls: Record<string, any> = {};
for (const [name, args] of [
  ['get_grid_status', { limit: 2 }],
  ['get_zone_detail', { fieldId: firstField?.id, zoneId: firstZone?.id, limit: 2 }],
  ['get_zone_alerts', {}],
  ['get_herd_status', { detail: 'cohort', limit: 2 }],
  ['get_nav_breakdown', { section: 'zones', limit: 2 }],
] as const) {
  if (name === 'get_zone_detail' && firstZone === undefined) {
    calls[name] = { skipped: 'no zone in seed state' };
    continue;
  }
  const res: any = await invokeTool(session, name, args as any);
  calls[name] = { ok: res.ok, code: res.code, dataKeys: Object.keys(res.data ?? {}).sort() };
}
console.log(JSON.stringify({
  seed,
  fields: st.fields.length,
  fieldsWithZones: st.fields.filter((f: any) => (f.zones ?? []).length > 0).length,
  zonesPerField: st.fields.map((f: any) => (f.zones ?? []).length),
  firstFieldId: firstField?.id,
  firstFieldAcres: firstField?.acres,
  firstZoneId: firstZone?.id,
  firstZoneAcres: firstZone?.acres,
  gridRef: firstField?.gridRef ?? null,
  herds: st.livestock.length,
  herdCohorts: st.livestock.map((h: any) => (h.cohorts ?? []).length),
  herdIndividuals: st.livestock.map((h: any) => (h.individuals ?? []).length),
  toolCount: names.length,
  exported,
  calls,
}, null, 2));
