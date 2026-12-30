/**
 * Fixed-seed probe 3 — live per-cell weather tick wiring (seed 1).
 * Plants corn on F-001 through the public dispatcher, jumps to a wet seed-1 day
 * (day 178, 9.1 mm), advances the day through the live agronomy/grid tick and
 * reads the resulting per-cell moisture and closed q_day. Shows that
 * `updateDirtyChunks` computes `cellDelta` inline and writes the per-cell
 * precipitation factor into `moistureMm` and the running-day quality channels.
 * Run: bun prompt_results/agent-extra-readiness/spatial/03-cell-weather-farmer/probes/probe-03-live-tick-wiring.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  gridEntryFor,
  lastGridTickStats,
} from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';
import { weatherForRunDay } from '../../../../../src/farmbench/engine/weather.ts';
import { cellDelta, hailSwathForDay } from '../../../../../src/farmbench/engine/spatial/weather-field.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const seeded = {
  ...run,
  state: {
    ...run.state,
    clock: { yearIndex: 0, day: 119, phase: 'morning' as const, ticks: 118 * 4 },
  },
};
const session = createSession(seeded);
const state = () => session.run.state;
const call = (name: string, args: any) => invokeTool(session, name, args);
async function step() {
  const result = await invokeTool(session, 'end_phase', {});
  if (
    result.code === 'PHASE_NOT_ALLOWED' &&
    (result.data as any)?.phase === 'reflection'
  ) {
    return invokeTool(session, 'end_day', {});
  }
  return result;
}

// 1. Plant through the public tools.
await call('order_input', { product: 'seed-corn', quantity: 1340000 });
await call('advance_one_day', {});
await call('configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operation: 'plant',
});
const plant = await call('plant_field', {
  fieldId: 'F-001',
  crop_id: 'corn',
  seed_units: 1206000,
  machineId: 'row_crop_tractor_150',
  operator: 'W-owner',
});
for (let i = 0; i < 4; i += 1) await step();

// 2. Jump to day 177 morning, then run day 177 and wet day 178 through the
//    live agronomy/grid tick (8 real phase ticks).
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    clock: { yearIndex: 0, day: 177, phase: 'morning' as const, ticks: 176 * 4 },
  },
};
const phases: Array<Record<string, unknown>> = [];
for (let i = 0; i < 8; i += 1) {
  await step();
  const stats = lastGridTickStats(session.gridWorld).find(
    (stat) => stat.fieldId === 'F-001',
  );
  phases.push({
    clock: state().clock,
    phase: stats?.phase ?? null,
    dirtyBefore: stats?.dirtyBefore ?? null,
    dirtyClosed: stats?.dirtyClosed ?? null,
    fieldQDay: stats ? Math.round(stats.fieldQDay * 1000) / 1000 : null,
    qDayByZone: stats?.qDayByZone ?? null,
  });
}

// 3. Per-cell evidence from the live world.
const entry = gridEntryFor(seed, 'F-001', session.gridWorld);
if (entry === undefined) throw new Error('live grid entry missing');
const cols = entry.field.grid.cols;
const wet = weatherForRunDay({
  seed,
  climate: state().climate,
  yearIndex: 0,
  day: 178,
  catalog,
});
const swath = hailSwathForDay(seed, 'F-001', 178, 0, wet.windDirectionDeg);
const row = 100;
const columns = [0, 25, 50, 75, 100, 125, 150, 175, 199];
const expected = columns.map((col) => {
  const delta = cellDelta(
    entry.field.grid,
    0,
    row * cols + col,
    seed,
    178,
    'night',
    swath,
    wet.windMs,
    {
      isWetDay: wet.isWetDay === true,
      convectiveCellIntensity: wet.convectiveCellIntensity ?? 0.5,
      windDirectionDeg: wet.windDirectionDeg,
    },
  );
  return { col, precipFactor: Math.round(delta.precipFactor * 1000) / 1000 };
});
const moisture = columns.map((col) => ({
  col,
  moistureMm:
    Math.round((entry.field.layers.moistureMm[row * cols + col] ?? 0) * 100) /
    100,
  qDay: Math.round((entry.field.qDay[row * cols + col] ?? 0) * 1000) / 1000,
}));
const qDayValues = Array.from(entry.field.qDay);
const uniqueQDay = new Set(qDayValues.map((value) => Math.round(value * 10000)));
const lastClose = entry.lastDayClose;

const out = {
  seed,
  plant: {
    code: plant.code,
    plantedZones: (state().fields[0].zones ?? []).map((zone: any) => ({
      id: zone.id,
      crop: zone.cropStand?.cropId ?? null,
    })),
  },
  wetDay: {
    day: 178,
    precipMm: wet.precipMm,
    isWetDay: wet.isWetDay,
    windMs: wet.windMs,
    windDirectionDeg: wet.windDirectionDeg,
    convectiveCellIntensity: wet.convectiveCellIntensity ?? null,
  },
  phases,
  liveGrid: {
    cellM: entry.cellM,
    cells: entry.field.grid.cells,
    rows: entry.field.grid.rows,
    cols: entry.field.grid.cols,
    moistureSampleRow: moisture,
    expectedPrecipFactorRow: expected,
    qDayUniqueCellValues: uniqueQDay.size,
    qDayMin: Math.min(...qDayValues),
    qDayMax: Math.max(...qDayValues),
    closedDay: lastClose?.cellsClosed ?? null,
    closedDayChannels: lastClose?.channels ?? null,
    closedSampledCells: lastClose?.sampledCells?.slice(0, 2) ?? null,
    lastNightClosed: entry.lastNightClosed,
  },
  stateQuality: state().gridQuality?.fields?.['F-001'] ?? null,
  lastStats: lastGridTickStats(session.gridWorld).find(
    (stat) => stat.fieldId === 'F-001',
  ),
};

console.log(JSON.stringify(out, null, 2));