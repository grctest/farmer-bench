/**
 * Fixed-seed probe 1 — orientation under `--seed 1` (realism_v1).
 * Does the public tool surface show per-zone soil/crop state, zone acreage,
 * field quality and the NAV breakdown before the agent acts?
 * Run: bun prompt_results/agent-extra-readiness/spatial/05-zone-rollup-farmer/probes/probe-01-orientation.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { listTools } from '../../../../../src/farmbench/tools/registry.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import { gridTickEnabled } from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);
const state = run.state;
const field = state.fields[0]!;
const tools = listTools().map((tool) => tool.name);

const zones = await invokeTool(session, 'get_management_zones', {
  fieldId: field.id,
});
const zoneDetail = await invokeTool(session, 'get_zone_detail', {
  fieldId: field.id,
  zoneId: 'Z-01',
});
const nav: any = await invokeTool(session, 'get_nav_breakdown', { limit: 5 });
const grid: any = await invokeTool(session, 'get_grid_status', {
  fieldId: field.id,
});
const observation = buildObservation(state, { catalog });
const obsJson = JSON.stringify(observation);
const zoneDetailJson = JSON.stringify(zoneDetail.data);
const managementJson = JSON.stringify(zones.data);
const gridRow = (grid.data as any)?.grids?.[0] ?? {};

console.log(
  JSON.stringify(
    {
      seed,
      ruleset: {
        rulesetId: (state as any).runConfig?.rulesetId ?? null,
        gridTickEnabled: gridTickEnabled(state),
        spatial: (state as any).runConfig?.spatial ?? null,
      },
      zones: {
        count: (field.zones ?? []).length,
        rows: (field.zones ?? []).map((zone: any) => ({
          id: zone.id,
          acres: zone.acres,
          yieldPotentialPct: zone.yieldPotentialPct,
        })),
        managementTool: {
          code: zones.code,
          exposesAcres: /"acres"/.test(managementJson),
          exposesYieldPotential: /"yieldPotentialPct"/.test(managementJson),
          exposesQDay: /qDay/.test(managementJson),
          exposesScalars: /"scalars"/.test(managementJson),
        },
        zoneDetail: {
          code: zoneDetail.code,
          exposesGrid: /"grid"/.test(zoneDetailJson),
          exposesQDay: /qDay/.test(zoneDetailJson),
          exposesQuality: /quality/i.test(zoneDetailJson),
        },
      },
      observation: {
        mentionsZones: /"zones"/.test(obsJson),
        mentionsZoneAcres: /"acres"/.test(obsJson),
        mentionsQDay: /qDay/.test(obsJson),
        mentionsGridQuality: /gridQuality/.test(obsJson),
        mentionsFieldQuality: /fieldQuality/i.test(obsJson),
        fieldKeyPresent: Object.hasOwn((observation as any).fields?.[0] ?? {}, 'zones'),
      },
      nav: {
        code: nav.code,
        totalCents: nav.data?.totalCents ?? null,
        growingCrops: nav.data?.components?.growingCrops ?? null,
        zoneLines: nav.data?.zones?.length ?? null,
        zonesTotal: nav.data?.zonesTotal ?? null,
      },
      grid: {
        code: grid.code,
        liveGridIsNull: gridRow.liveGrid === null,
        gridRef: gridRow.grid ?? null,
        mentionsQDay: /qDay/.test(JSON.stringify(grid.data)),
      },
      toolSurface: {
        toolCount: tools.length,
        zoneQualityTools: tools
          .filter((name) => /zone|grid|nav|quality/i.test(name))
          .sort(),
      },
    },
    null,
    2,
  ),
);
