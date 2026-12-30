/**
 * Fixed-seed probe 1 — orientation, geometry and ruleset gating (seed 1).
 * Does the public tool surface tell the agent whether a grid exists, its 1 m
 * cell size, and which ruleset gates raster allocation before it relies on
 * cell data? Also checks createGridRef geometry against CHUNK_CELLS.
 * Run: bun prompt_results/agent-extra-readiness/spatial/04-one-metre-grid-farmer/probes/probe-01-orientation.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { listTools } from '../../../../../src/farmbench/tools/registry.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import {
  CHUNK_CELLS,
  createGridRef,
  gridGeometryFor,
} from '../../../../../src/farmbench/engine/spatial/grid.ts';
import { gridTickEnabled } from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);
const state = run.state;
const field = state.fields[0]!;

const keysOf = (value: unknown) =>
  value !== null && typeof value === 'object'
    ? Object.keys(value as object).sort()
    : [];

const gridStatus: any = await invokeTool(session, 'get_grid_status', {
  fieldId: field.id,
});
const fieldStatus: any = await invokeTool(session, 'get_field_status', {
  field_ids: [field.id],
});
const observation = buildObservation(state, { catalog });
const gridRow = (gridStatus.data?.grids ?? [])[0] ?? {};
const fieldRow = (fieldStatus.data?.fields ?? [])[0] ?? {};

const gridJson = JSON.stringify(gridStatus.data);
const fieldJson = JSON.stringify(fieldStatus.data);
const observationJson = JSON.stringify(observation);

// Geometry: expected raster count at 1 m for this field.
const ref = createGridRef(field.id, field.widthM, field.lengthM, 1);
const expectedCols = Math.ceil(field.widthM / 1);
const expectedRows = Math.ceil(field.lengthM / 1);
const chunkCols = Math.ceil(expectedCols / CHUNK_CELLS);
const chunkRows = Math.ceil(expectedRows / CHUNK_CELLS);
const geometry = gridGeometryFor(field.widthM, field.lengthM, 1);

// Ruleset gating: does the run encode a ruleset, and is the grid tick live?
const runConfig = (state as any).runConfig ?? null;

console.log(
  JSON.stringify(
    {
      seed,
      ruleset: {
        runConfigRulesetId: runConfig?.rulesetId ?? null,
        gridTickEnabled: gridTickEnabled(state),
        fieldHasGridRef: field.gridRef !== undefined,
        fieldHasZones: field.zones !== undefined,
      },
      toolSurface: {
        toolCount: listTools().length,
        gridTools: listTools()
          .map((tool) => tool.name)
          .filter((name) => /grid|cell|zone|coverage|spatial/i.test(name)),
        gridMentions: listTools()
          .filter((tool) => /grid|cell size|cellM/i.test(tool.description ?? ''))
          .map((tool) => tool.name),
      },
      gridTool: {
        code: gridStatus.code,
        rowKeys: keysOf(gridRow),
        gridRef: gridRow.grid ?? null,
        liveGridIsNull: gridRow.liveGrid === null,
        liveGridCellM: gridRow.liveGrid?.cellM ?? null,
        mentionsCellM: /"cellM"/.test(gridJson),
        mentionsCells: /"cells"/.test(gridJson),
        mentionsChunkCells: /"chunkCells"/.test(gridJson),
        mentionsRuleset: /ruleset/i.test(gridJson),
      },
      fieldTool: {
        code: fieldStatus.code,
        rowKeys: keysOf(fieldRow),
        mentionsGridRef: /gridRef/.test(fieldJson),
        mentionsCellM: /"cellM"/.test(fieldJson),
        mentionsZones: /"zones"/.test(fieldJson),
      },
      observation: {
        topLevelKeys: keysOf(observation),
        mentionsGrid: /"grid"/.test(observationJson),
        mentionsCellM: /"cellM"/.test(observationJson),
        mentionsRuleset: /ruleset/i.test(observationJson),
        mentionsZoneCount: /"zones"/.test(observationJson),
      },
      geometry: {
        fieldWidthM: field.widthM,
        fieldLengthM: field.lengthM,
        CHUNK_CELLS,
        expectedCols,
        expectedRows,
        gridRef: {
          cellM: ref.cellM,
          cols: ref.cols,
          rows: ref.rows,
          cells: ref.cells,
          chunkCols: ref.chunkCols,
          chunkRows: ref.chunkRows,
          chunks: ref.chunks,
        },
        matchesExpected:
          ref.cols === expectedCols &&
          ref.rows === expectedRows &&
          ref.chunkCols === chunkCols &&
          ref.chunkRows === chunkRows &&
          ref.cells === expectedCols * expectedRows,
        storedGridRef: field.gridRef ?? null,
        storedMatchesGeometry:
          field.gridRef !== undefined &&
          field.gridRef.widthCells === geometry.cols &&
          field.gridRef.heightCells === geometry.rows &&
          field.gridRef.chunkCells === CHUNK_CELLS,
      },
    },
    null,
    2,
  ),
);
