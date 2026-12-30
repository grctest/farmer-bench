/**
 * Fixed-seed probe 2 — raster allocation, four-phase tick cadence and
 * deterministic per-cell addressing (seed 1).
 * Advances one full day (4 phases) through the public dispatcher and records
 * the grid entry, per-phase tick stats and checksum movement. Also checks
 * `cellRngIndex` stability across chunk layouts and layer salts.
 * Run: bun prompt_results/agent-extra-readiness/spatial/04-one-metre-grid-farmer/probes/probe-02-allocation-tick.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  GRID_TICKS_PER_YEAR,
  gridEntryFor,
  gridLiveChecksum,
  gridTickEnabled,
  lastGridTickStats,
} from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';
import { LAYER_NAMES } from '../../../../../src/farmbench/engine/spatial/layers.ts';
import {
  CHUNK_CELLS,
  cellRngIndex,
  createGridRef,
} from '../../../../../src/farmbench/engine/spatial/grid.ts';
import { uniform } from '../../../../../src/farmbench/core/rng.ts';
import {
  DAYS_PER_CROP_YEAR,
  PHASES_PER_DAY,
  TICKS_PER_CROP_YEAR,
} from '../../../../../src/farmbench/core/calendar.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);
const field = run.state.fields[0]!;

const before = gridEntryFor(seed, field.id, session.gridWorld);
const checksumBefore = gridLiveChecksum(session.gridWorld);

const perPhase: Array<Record<string, unknown>> = [];
for (let step = 0; step < 4; step += 1) {
  if (session.reflectionPhase) await invokeTool(session, 'end_day', {});
  const clockBefore = { ...session.run.state.clock };
  const res: any = await invokeTool(session, 'end_phase', {});
  const clockAfter = { ...session.run.state.clock };
  const entry = gridEntryFor(seed, field.id, session.gridWorld);
  const stats = lastGridTickStats().find((stat) => stat.fieldId === field.id);
  perPhase.push({
    step,
    code: res.code,
    clockBefore: { day: clockBefore.day, phase: clockBefore.phase, ticks: clockBefore.ticks },
    clockAfter: { day: clockAfter.day, phase: clockAfter.phase, ticks: clockAfter.ticks },
    tickedPhase: stats?.phase ?? null,
    dirtyBefore: stats?.dirtyBefore ?? null,
    dirtyClosed: stats?.dirtyClosed ?? null,
    liveChecksum: gridLiveChecksum(session.gridWorld),
    entryChecksum: entry?.checksum ?? null,
    lastNightClosed: entry?.lastNightClosed ?? null,
  });
}

const entry = gridEntryFor(seed, field.id, session.gridWorld);
const checksumAfterDay = gridLiveChecksum(session.gridWorld);

// Second fresh run, same seed: the 1-day checksum must replay identically.
const run2 = await createRun({ seed, catalog });
const session2 = createSession(run2);
for (let step = 0; step < 4; step += 1) {
  if (session2.reflectionPhase) await invokeTool(session2, 'end_day', {});
  await invokeTool(session2, 'end_phase', {});
}
const checksumReplay = gridLiveChecksum(session2.gridWorld);

// Per-cell addressing: same (row, col) across two different chunk layouts.
const refA = createGridRef(field.id, field.widthM, field.lengthM, 1);
const refB = createGridRef(field.id, field.lengthM, field.widthM, 1);
const row = 5;
const col = 7;
const rngA = cellRngIndex(refA, row * refA.cols + col, 0);
const rngB = cellRngIndex(refB, row * refB.cols + col, 0);
const salt0 = cellRngIndex(refA, row * refA.cols + col, 0);
const salt1 = cellRngIndex(refA, row * refA.cols + col, 1);
const draw0 = uniform(seed, 'grid.soil', 0, 'grid/F-001/chunk/0', salt0 + 1);
const draw1 = uniform(seed, 'grid.soil', 0, 'grid/F-001/chunk/0', salt1 + 1);

console.log(
  JSON.stringify(
    {
      seed,
      allocation: {
        entryBeforeFirstTick: before !== undefined,
        entryAfterDay: entry !== undefined,
        layerCount: LAYER_NAMES.length,
        layerLength: entry?.field.layers.moistureMm.length ?? null,
        gridCells: entry?.field.grid.cells ?? null,
        gridChunks: entry?.field.grid.chunks ?? null,
        layerBytes:
          entry === undefined
            ? null
            : Object.values(entry.field.layers).reduce(
                (sum, layer) => sum + layer.byteLength,
                0,
              ),
      },
      tickCadence: {
        GRID_TICKS_PER_YEAR,
        TICKS_PER_CROP_YEAR,
        PHASES_PER_DAY,
        DAYS_PER_CROP_YEAR,
        constantMatches1460: GRID_TICKS_PER_YEAR === 1460,
        gridTickEnabled: gridTickEnabled(session.run.state),
        ticksAfterOneDay: session.run.state.clock.ticks,
        checksumBefore,
        checksumAfterDay,
        checksumChanged: checksumBefore !== checksumAfterDay,
        checksumReplayMatches: checksumReplay === checksumAfterDay,
        tickedPhases: perPhase.map((row) => row['tickedPhase']),
        perPhase,
      },
      addressing: {
        CHUNK_CELLS,
        refACols: refA.cols,
        refBCols: refB.cols,
        cellRngIndexA: rngA,
        cellRngIndexB: rngB,
        sameCellSameIndex: rngA === rngB,
        saltDistinct: salt0 !== salt1,
        drawSalt0: draw0,
        drawSalt1: draw1,
        drawsDistinct: draw0 !== draw1,
      },
    },
    null,
    2,
  ),
);
