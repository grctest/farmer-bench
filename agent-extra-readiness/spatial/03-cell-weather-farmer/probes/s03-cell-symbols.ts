import { cellDelta, cellWeatherInputs, hailSwathForDay } from '/workspace/farmer-bench/src/farmbench/engine/spatial/weather-field.ts';
import { ensureFieldGrid, createGridWorld } from '/workspace/farmer-bench/src/farmbench/engine/spatial/grid-tick.ts';
import { accumulateQualityTick, closeDayCell, DEFAULT_SENSITIVITIES } from '/workspace/farmer-bench/src/farmbench/engine/spatial/kernels.ts';

const L = (...a: unknown[]) => console.log(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '));
const world = createGridWorld();
const soils = { nitrogenKgHa: 120, phosphorusKgHa: 40, potassiumKgHa: 160, ph: 6.5, organicMatterPct: 3, moistureMm: 30, fieldCapacityMm: 40, wiltingPointMm: 12 };
const entry = ensureFieldGrid({ seed: '1', fieldId: 'F-PROBE', widthM: 100, lengthM: 100, requestedCellM: 1, soils, world });
const grid = entry.field.grid;
const swath = hailSwathForDay('1', 'F-PROBE', 100, 1);
L('SWATH day100', swath);
L('GRID', JSON.stringify({ cols: grid.cols, rows: grid.rows, chunks: grid.chunks, cells: grid.cells }));
const chunkOf = (col: number) => Math.floor(col / 64) * grid.chunkCols;

const d1 = cellDelta(grid, chunkOf(23), 23, '1', 100, 'morning', swath, 2);
const d2 = cellDelta(grid, chunkOf(23), 23, '1', 100, 'morning', swath, 2);
L('DETERMINISM same seed/day/cell identical', JSON.stringify(d1) === JSON.stringify(d2));
L('CELL23 delta', d1);
const otherPhase = cellDelta(grid, chunkOf(23), 23, '1', 100, 'afternoon', swath, 2);
L('PHASE changes temp delta', d1.tempDeltaC !== otherPhase.tempDeltaC, d1.tempDeltaC, otherPhase.tempDeltaC);

const band = Array.from({ length: grid.cols }, (_, col) => cellDelta(grid, chunkOf(col), col, '1', 100, 'morning', swath, 2).hailSwath01);
const first = band.findIndex(v => v > 0);
const last = band.findLastIndex(v => v > 0);
L('HAIL band nonzero cols', first, '..', last, 'contiguous?', band.slice(first, last + 1).every(v => v > 0), 'peak', Math.max(...band).toFixed(3), 'sample', band.slice(Math.max(0, first - 1), first + 3).map(v => Number(v.toFixed(3))));
const drift = Array.from({ length: 1000 }, (_, i) => cellDelta(grid, chunkOf(i % grid.cols), i, '1', 100, 'morning', { ...swath, active: false }, 2).driftExposure01);
L('DRIFT produced per cell', drift.filter(v => v > 0).length, 'of', drift.length, 'max', Math.max(...drift).toFixed(3));

const hot = cellWeatherInputs(20, 10, 25, { ...d1, tempDeltaC: 0.5, precipFactor: 1.1 });
const cold = cellWeatherInputs(20, 10, 25, { ...d1, tempDeltaC: -0.5, precipFactor: 0.9 });
L('CELLINPUTS hot', hot, 'cold', cold, 'tempDelta reaches tMin/tMax', hot.tMinC !== cold.tMinC, 'precip reaches', hot.precipMm !== cold.precipMm);

function qdayFor(gddTick: number, physicalQuality: number): number {
  const running: Record<string, number> = {};
  const weight: Record<string, number> = {};
  accumulateQualityTick(running, weight, { waterQuality: 1, nutrientQuality: 1, thermalQuality: 1, pestQuality: 1, physicalQuality, managementQuality: 1, gddTick });
  return closeDayCell(running, weight, DEFAULT_SENSITIVITIES);
}
const qHot = qdayFor(Math.max(0, (hot.tMinC + hot.tMaxC) / 2 - 10) / 4, 1);
const qCold = qdayFor(Math.max(0, (cold.tMinC + cold.tMaxC) / 2 - 10) / 4, 1);
L('THERMAL tempDelta effect on qDay when all other channels=1', qHot, qCold, 'equal?', qHot === qCold);
const peakCol = band.indexOf(Math.max(...band));
const swathCell = cellDelta(grid, chunkOf(peakCol), peakCol, '1', 100, 'morning', swath, 2);
const phys = Math.max(0, 1 - 0.5 * swathCell.hailSwath01);
L('HAIL peak col', peakCol, 'hailSwath01', swathCell.hailSwath01.toFixed(3), 'physicalQuality', phys.toFixed(3), 'qDay with hail', qdayFor(1, phys).toFixed(4), 'qDay no hail', qdayFor(1, 1).toFixed(4));
