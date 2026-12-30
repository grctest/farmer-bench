/**
 * Seed-1 probe: get_zone_detail pageAudit completeness and cost at the default
 * 25-row limit on the real 80,900-cell zone.
 * Run: bun prompt_results/agent-extra-readiness/observability/zone-observability-farmer/probes/probe-07-zone-detail-cost.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const session = createSession(run);
const st: any = session.run.state;
const field = st.fields[0];
const zoneId = field.zones[0].id;

const timings: number[] = [];
let last: any;
for (let i = 0; i < 3; i += 1) {
  const t0 = performance.now();
  last = await invokeTool(session, 'get_zone_detail', { fieldId: field.id, zoneId, limit: 25 });
  timings.push(Math.round(performance.now() - t0));
}
const small: any = await invokeTool(session, 'get_zone_detail', { fieldId: field.id, zoneId, limit: 5 });
console.log(JSON.stringify({
  zoneCellsTotal: last.data?.cellsTotal,
  pageRows: last.data?.cells?.length,
  pageAuditLimit25: last.data?.pageAudit,
  timingsMsLimit25: timings,
  pageAuditLimit5: small.data?.pageAudit,
  fieldCells: field.gridRef.widthCells * field.gridRef.heightCells,
}, null, 2));
