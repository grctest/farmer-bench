/**
 * Fixed-seed probe 2 — determinism and spatial structure of `cellDelta` and
 * `hailSwathForDay` at seed 1, plus the `cellWeatherInputs` mapping.
 * Uses the exact seed-1 F-001 geometry (200 cols × 809 rows at 1 m).
 * Run: bun prompt_results/agent-extra-readiness/spatial/03-cell-weather-farmer/probes/probe-02-seeded-cell-delta.seed1.ts
 */
import { createGridRef } from '../../../../../src/farmbench/engine/spatial/grid.ts';
import {
  cellDelta,
  cellWeatherInputs,
  hailSwathForDay,
} from '../../../../../src/farmbench/engine/spatial/weather-field.ts';

const seed = '1';
const fieldId = 'F-001';
const day = 178;
const phase = 'morning';
const windMs = 9.9;
const windDirectionDeg = 123;
const grid = createGridRef(fieldId, 200, 809, 1);
const row = 100;

const swathA = hailSwathForDay(seed, fieldId, day, 1, windDirectionDeg);
const swathB = hailSwathForDay(seed, fieldId, day, 1, windDirectionDeg);
const noHail = hailSwathForDay(seed, fieldId, day, 0, windDirectionDeg);

const sample = (col: number) => {
  const cellIndex = row * grid.cols + col;
  const first = cellDelta(
    grid,
    0,
    cellIndex,
    seed,
    day,
    phase,
    swathA,
    windMs,
    {
      isWetDay: true,
      convectiveCellIntensity: 0.958,
      windDirectionDeg,
    },
  );
  const second = cellDelta(
    grid,
    0,
    cellIndex,
    seed,
    day,
    phase,
    swathA,
    windMs,
    {
      isWetDay: true,
      convectiveCellIntensity: 0.958,
      windDirectionDeg,
    },
  );
  const wetInputs = cellWeatherInputs(9.1 / 4, 15.9, 30, first);
  const dryInputs = cellWeatherInputs(
    9.1 / 4,
    15.9,
    30,
    cellDelta(grid, 0, cellIndex, seed, day, phase, swathA, windMs, {
      isWetDay: false,
      convectiveCellIntensity: 0.958,
      windDirectionDeg,
    }),
  );
  return {
    col,
    cellIndex,
    deterministic:
      JSON.stringify(first) === JSON.stringify(second) &&
      first.tempDeltaC === second.tempDeltaC &&
      first.precipFactor === second.precipFactor &&
      first.hailSwath01 === second.hailSwath01 &&
      first.driftExposure01 === second.driftExposure01,
    delta: {
      tempDeltaC: round4(first.tempDeltaC),
      precipFactor: round4(first.precipFactor),
      hailSwath01: round4(first.hailSwath01),
      driftExposure01: round4(first.driftExposure01),
    },
    wetCellInputs: {
      precipMm: round4(wetInputs.precipMm),
      tMinC: wetInputs.tMinC,
      tMaxC: wetInputs.tMaxC,
    },
    dryDayPrecipFactor: round4(
      cellDelta(grid, 0, cellIndex, seed, day, phase, swathA, windMs, {
        isWetDay: false,
        convectiveCellIntensity: 0.958,
        windDirectionDeg,
      }).precipFactor,
    ),
    dryCellInputs: {
      precipMm: round4(dryInputs.precipMm),
      tMinC: dryInputs.tMinC,
      tMaxC: dryInputs.tMaxC,
    },
  };
};

const columns = [0, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 120, 140, 160, 180, 199];
const samples = columns.map(sample);

// A second, independent call chain for the same (day, cell) must be identical.
const probeCell = row * grid.cols + 100;
const again = cellDelta(
  grid,
  0,
  probeCell,
  seed,
  day,
  phase,
  swathA,
  windMs,
  { isWetDay: true, convectiveCellIntensity: 0.958, windDirectionDeg },
);
const first = cellDelta(
  grid,
  0,
  probeCell,
  seed,
  day,
  phase,
  swathA,
  windMs,
  { isWetDay: true, convectiveCellIntensity: 0.958, windDirectionDeg },
);
const otherSeed = cellDelta(
  grid,
  0,
  probeCell,
  '2',
  day,
  phase,
  swathA,
  windMs,
  { isWetDay: true, convectiveCellIntensity: 0.958, windDirectionDeg },
);
const otherDay = cellDelta(
  grid,
  0,
  probeCell,
  seed,
  day + 1,
  phase,
  swathA,
  windMs,
  { isWetDay: true, convectiveCellIntensity: 0.958, windDirectionDeg },
);

// Hail band contiguity: walk every column of one row and find the active span.
const hailByColumn: number[] = [];
for (let col = 0; col < grid.cols; col += 1) {
  const delta = cellDelta(
    grid,
    0,
    row * grid.cols + col,
    seed,
    day,
    phase,
    swathA,
    windMs,
    { isWetDay: true, convectiveCellIntensity: 0.958, windDirectionDeg },
  );
  hailByColumn.push(delta.hailSwath01);
}
const insideColumns = hailByColumn
  .map((value, index) => (value > 0 ? index : -1))
  .filter((index) => index >= 0);
let contiguous = insideColumns.length > 0;
for (let i = 1; i < insideColumns.length; i += 1) {
  if (insideColumns[i] !== insideColumns[i - 1] + 1) contiguous = false;
}
const peakColumn = hailByColumn.indexOf(Math.max(...hailByColumn));

function round4(value: number): number {
  return Math.round(value * 10000) / 10000;
}

console.log(
  JSON.stringify(
    {
      seed,
      day,
      grid: { cols: grid.cols, rows: grid.rows, cells: grid.cells },
      swath: {
        deterministic:
          JSON.stringify(swathA) === JSON.stringify(swathB),
        active: swathA.active,
        centreU: round4(swathA.centreU),
        halfWidthU: round4(swathA.halfWidthU),
        peak: round4(swathA.peak),
        noHailActive: noHail.active,
        noHailPeak: noHail.peak,
      },
      determinism: {
        sameSeedDayPhaseCell: JSON.stringify(first) === JSON.stringify(again),
        otherSeedDiffers: JSON.stringify(first) !== JSON.stringify(otherSeed),
        otherDayDiffers: JSON.stringify(first) !== JSON.stringify(otherDay),
      },
      perColumnSamples: samples,
      hailBand: {
        activeColumnCount: insideColumns.length,
        firstColumn: insideColumns[0] ?? null,
        lastColumn: insideColumns[insideColumns.length - 1] ?? null,
        contiguous,
        peakColumn,
        peakValue: round4(Math.max(...hailByColumn)),
        edgeValue: round4(
          hailByColumn[insideColumns[0] ?? 0] ?? 0,
        ),
        outsideZeroCount: hailByColumn.filter((value) => value === 0).length,
      },
    },
    null,
    2,
  ),
);