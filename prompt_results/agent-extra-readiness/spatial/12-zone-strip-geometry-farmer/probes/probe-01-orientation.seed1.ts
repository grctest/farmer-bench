/**
 * Fixed-seed probe 1 — orientation under `--seed 1` (realism_v1).
 * Does the agent see per-zone acres, grid dimensions and strip row ranges
 * through the public tool surface before it acts (and after a tick)?
 * Run: bun prompt_results/agent-extra-readiness/spatial/12-zone-strip-geometry-farmer/probes/probe-01-orientation.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { listTools } from '../../../../../src/farmbench/tools/registry.ts';
import { gridTickEnabled } from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run: any = await createRun({ seed, catalog });
const session = createSession(run);
const state: any = run.state;
const field = state.fields[0]!;
const tools = listTools().map((tool) => tool.name);

const gridBefore: any = await invokeTool(session, 'get_grid_status', {
  fieldId: field.id,
});
const beforeRow = (gridBefore.data as any)?.grids?.[0] ?? {};

await invokeTool(session, 'advance_one_day', {});
const stateAfter: any = session.run.state;
const fieldAfter = stateAfter.fields[0]!;
const gridAfter: any = await invokeTool(session, 'get_grid_status', {
  fieldId: fieldAfter.id,
});
const afterRow = (gridAfter.data as any)?.grids?.[0] ?? {};

console.log(
  JSON.stringify(
    {
      seed,
      ruleset: {
        rulesetId: state.runConfig?.rulesetId ?? null,
        gridTickEnabled: gridTickEnabled(state),
      },
      field: {
        id: field.id,
        acres: field.acres,
        widthM: field.widthM,
        lengthM: field.lengthM,
        gridRef: field.gridRef ?? null,
        zoneCount: (field.zones ?? []).length,
        zones: (field.zones ?? []).map((zone: any) => ({
          id: zone.id,
          acres: zone.acres,
          yieldPotentialPct: zone.yieldPotentialPct ?? null,
        })),
        zoneAcresTotal: (field.zones ?? []).reduce(
          (sum: number, zone: any) => sum + zone.acres,
          0,
        ),
      },
      toolSurface: {
        get_grid_statusListed: tools.includes('get_grid_status'),
        get_management_zonesListed: tools.includes('get_management_zones'),
      },
      gridBeforeTick: {
        code: gridBefore.code,
        gridRef: beforeRow.grid ?? null,
        liveGridIsNull: beforeRow.liveGrid === null,
        strips: beforeRow.liveGrid?.strips ?? null,
      },
      gridAfterOneDay: {
        code: gridAfter.code,
        liveGridIsNull: afterRow.liveGrid === null,
        cellM: afterRow.liveGrid?.cellM ?? null,
        strips: afterRow.liveGrid?.strips ?? null,
        qDayByZone: afterRow.liveGrid?.lod?.qDayByZone ?? null,
        fieldQDay: afterRow.liveGrid?.lod?.fieldQDay ?? null,
      },
      lastNightClosed: afterRow.liveGrid?.lastNightClosed ?? null,
    },
    null,
    2,
  ),
);
