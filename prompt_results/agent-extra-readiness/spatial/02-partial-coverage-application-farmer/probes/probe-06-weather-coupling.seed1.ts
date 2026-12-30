/**
 * Fixed-seed probe 6 — field weather / drift coupling to a local spray.
 * Seed 1 geometry, day 200 (summer). Shows per-cell hail swath + drift deltas,
 * wind-scaled drift loss on the spray kernel, and the zone-commit call site
 * (no wind passed) vs the grid-tick delta path (wind applied).
 * Run: bun <this file>
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  cellDelta,
  cellWeatherInputs,
  hailSwathForDay,
} from '../../../../../src/farmbench/engine/spatial/weather-field.ts';
import {
  applySprayToZones,
  sprayDriftTransport,
} from '../../../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';
import {
  chunkOfCell,
  gridGeometryFor,
} from '../../../../../src/farmbench/engine/spatial/grid.ts';
import { fieldLocationFromId } from '../../../../../src/farmbench/engine/weather.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const field = run.state.fields[0];
const geom = gridGeometryFor(field.widthM, field.lengthM, 1);
const grid: any = {
  fieldId: field.id,
  widthM: field.widthM,
  heightM: field.lengthM,
  cellM: 1 as const,
  ...geom,
};
const centroid = fieldLocationFromId(field.id);
const day = 200;

const activeSwath = hailSwathForDay('1', field.id, day, 1, 90);
const inactiveSwath = hailSwathForDay('1', field.id, day, 0, 90);
const sampleCells = [0, 40, 100, 160, 199].map((col) => {
  const cellIndex = 100 * grid.cols + col;
  const chunkId = chunkOfCell(grid, cellIndex);
  const active = cellDelta(
    grid,
    chunkId,
    cellIndex,
    '1',
    day,
    'morning',
    activeSwath,
    3,
    undefined,
    undefined,
    undefined,
    centroid,
  );
  const inactive = cellDelta(
    grid,
    chunkId,
    cellIndex,
    '1',
    day,
    'morning',
    inactiveSwath,
    3,
    undefined,
    undefined,
    undefined,
    centroid,
  );
  const wx = cellWeatherInputs(5, 12, 26, active);
  return {
    col,
    activeHail: active.hailSwath01,
    inactiveHail: inactive.hailSwath01,
    activeTempDeltaC: active.tempDeltaC,
    activePrecipFactor: active.precipFactor,
    driftExposure01: active.driftExposure01,
    cellTMaxC: wx.tMaxC,
  };
});

const baseSoil = (field.zoneSoils as any)?.['Z-01'] ?? field.soil;
const zones: any[] = [
  { id: 'Z-01', acres: 20, soil: { ...baseSoil } },
  { id: 'Z-02', acres: 20, soil: { ...baseSoil } },
];

const noWind = applySprayToZones(zones, {
  fieldId: 'F-001',
  workOrderId: 'WO-W1',
  productId: 'herbicide-broadleaf',
  rateLPerAcre: 2.5,
  targetZoneIds: ['Z-01'],
  yearIndex: 0,
  day,
  cropId: 'corn',
});
const windy = applySprayToZones(zones, {
  fieldId: 'F-001',
  workOrderId: 'WO-W2',
  productId: 'herbicide-broadleaf',
  rateLPerAcre: 2.5,
  targetZoneIds: ['Z-01'],
  yearIndex: 0,
  day,
  cropId: 'corn',
  windMs: 10,
});

const out = {
  seed: '1',
  day,
  swath: {
    active: activeSwath,
    inactive: inactiveSwath,
  },
  perCell: sampleCells,
  driftTransport: {
    calm: sprayDriftTransport({ windMs: 1, rateLPerAcre: 2.5 }),
    windy: sprayDriftTransport({ windMs: 10, rateLPerAcre: 2.5 }),
  },
  kernelWithWind: {
    noWindLog: noWind.log[0],
    windyLog: windy.log[0],
  },
};

console.log(JSON.stringify(out, null, 2));
