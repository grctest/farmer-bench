/** Probe 1: under --seed 1, what does the agent see about cellM, the LOD cap and the LOD warning? */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import { GRID_ESTIMATE_LAYERS } from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  DEFAULT_MAX_GRID_MB,
  estimateGridMB,
} from '../../../../../src/farmbench/engine/spatial/parallel/lod.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { listTools } from '../../../../../src/farmbench/tools/registry.ts';
import { gridGeometryFor } from '../../../../../src/farmbench/engine/spatial/grid.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1' });
const field = run.state.fields[0]!;
const gridRef = field.gridRef!;
const geometry1m = gridGeometryFor(field.widthM, field.lengthM, 1);
const estimateAt1m = estimateGridMB(geometry1m.cells, GRID_ESTIMATE_LAYERS);

const allTools = listTools();
const gridTools = allTools
  .map((tool) => tool.name)
  .filter((name) => /grid|lod|cell|snapshot|delta/i.test(name));
const toolsAcceptingMaxGridMB = allTools
  .filter((tool) => JSON.stringify(tool.inputSchema).includes('maxGridMB'))
  .map((tool) => tool.name);
const toolsAcceptingCellM = allTools
  .filter((tool) => JSON.stringify(tool.inputSchema).includes('cellM'))
  .map((tool) => tool.name);

const observation = buildObservation(run.state, { catalog, seed: '1' });
const obsJson = JSON.stringify(observation);
const observationMentions = {
  cellM: obsJson.includes('cellM'),
  lod: /"lod"|LOD/i.test(obsJson),
  maxGridMB: obsJson.includes('maxGridMB'),
  gridRef: obsJson.includes('gridRef'),
  noticeCount: observation.notices.length,
};

const session = createSession(run);
const phase = await invokeTool(session, 'end_phase', {});
const gridStatus = await invokeTool(session, 'get_grid_status', {});
const grids = (gridStatus.data as { grids?: Record<string, unknown>[] })?.grids ?? [];
const firstRow = grids[0] as
  | { grid?: Record<string, unknown>; liveGrid?: Record<string, unknown> }
  | undefined;
const live = (firstRow?.liveGrid ?? {}) as Record<string, unknown>;

console.log(
  JSON.stringify(
    {
      seed: '1',
      field: {
        id: field.id,
        acres: field.acres,
        widthM: field.widthM,
        lengthM: field.lengthM,
        cellM: gridRef.cellM,
        cells1m: geometry1m.cells,
        chunks: geometry1m.chunks,
        estimateMB1m: Number(estimateAt1m.toFixed(2)),
        defaultMaxGridMB: DEFAULT_MAX_GRID_MB,
        withinCap: estimateAt1m <= DEFAULT_MAX_GRID_MB,
      },
      toolSurface: {
        gridToolNames: gridTools,
        toolsAcceptingMaxGridMB,
        toolsAcceptingCellM,
      },
      observationMentions,
      getGridStatus: {
        code: gridStatus.code,
        endPhase: { ok: phase.ok, code: phase.code, tick: session.run.state.clock.ticks },
        gridRef: firstRow?.grid ?? null,
        lod: live['lod'] ?? null,
      },
    },
    null,
    2,
  ),
);
