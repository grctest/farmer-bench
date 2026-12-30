/**
 * Fixed-seed probe 5 — configure deliberate uneven zone acreage (70/30) through
 * the public `define_management_zones` tool under seed 1, then confirm the
 * strip rows track the acreage and remain observable via `get_grid_status`.
 * Run: bun prompt_results/agent-extra-readiness/spatial/12-zone-strip-geometry-farmer/probes/probe-05-public-zone-config.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { plantZone } from '../../../../../src/farmbench/engine/crop-zones.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run: any = await createRun({ seed, catalog });
const session = createSession(run);
const fieldId = run.state.fields[0]!.id;

const defined: any = await invokeTool(session, 'define_management_zones', {
  fieldId,
  plan: [
    { id: 'Z-01', acres: 28, yieldPotentialPct: 110 },
    { id: 'Z-02', acres: 12, yieldPotentialPct: 90 },
  ],
});
const zoneDetail: any = await invokeTool(session, 'get_management_zones', {
  fieldId,
});

// Plant the redesigned zones so Night close runs.
const stateAfterDefine: any = session.run.state;
const fieldNow = stateAfterDefine.fields[0]!;
let zones: any = fieldNow.zones;
for (const zone of zones) {
  zones = plantZone(zones, {
    fieldId,
    zoneId: zone.id,
    cropId: 'winter_wheat',
    day: 1,
    yearIndex: 0,
    zoneAcres: zone.acres,
    soilTempC: 5,
    catalogMaxYield: 120,
    referencePriceCentsPerUnit: 500,
  });
}
session.run.state = {
  ...stateAfterDefine,
  fields: [{ ...fieldNow, zones }],
};
await invokeTool(session, 'advance_one_day', {});
const grid: any = await invokeTool(session, 'get_grid_status', { fieldId });

console.log(
  JSON.stringify(
    {
      seed,
      define: {
        code: defined.code,
        zoneCount: defined.data?.zoneCount ?? null,
        headlandAcres: defined.data?.headlandAcres ?? null,
      },
      managementZones: zoneDetail.data,
      gridStrips:
        (grid.data as any)?.grids?.[0]?.liveGrid?.strips ?? null,
      qDayByZone:
        session.run.state.gridQuality?.fields?.[fieldId]?.qDayByZone ?? null,
    },
    null,
    2,
  ),
);
