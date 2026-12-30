/**
 * Fixed-seed probe 2 — pure strip geometry checks under seed 1 constants.
 * Covers acres proportionality, last-zone remainder, headland exclusion,
 * zero-row neutrality, cell addressing (`row * cols + col`) and hashing.
 * Run: bun prompt_results/agent-extra-readiness/spatial/12-zone-strip-geometry-farmer/probes/probe-02-strip-geometry.seed1.ts
 */
import { allocFieldGrid } from '../../../../../src/farmbench/engine/spatial/layers.ts';
import { zoneMean } from '../../../../../src/farmbench/engine/spatial/layers.ts';
import { hashCells } from '../../../../../src/farmbench/engine/spatial/grid.ts';
import { zoneStripsForField } from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';
import { qDayRollup } from '../../../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';
import { fieldRollup } from '../../../../../src/farmbench/engine/spatial/layers.ts';
import { createSoil } from '../../../../../src/farmbench/engine/soil.ts';

const soil = createSoil('loam');
function gridOf(widthM: number, heightM: number) {
  return allocFieldGrid('F-PROBE', widthM, heightM, 1, {
    nitrogenKgHa: soil.nitrogenKgHa,
    phosphorusKgHa: soil.phosphorusKgHa,
    potassiumKgHa: soil.potassiumKgHa,
    ph: soil.ph,
    organicMatterPct: soil.organicMatterPct,
    moistureMm: soil.waterMm,
    fieldCapacityMm: soil.fieldCapacityMm,
    wiltingPointMm: soil.wiltingPointMm,
  });
}

function describe(
  label: string,
  field: ReturnType<typeof gridOf>,
  fieldAcres: number,
  zones: Array<{ id: string; acres: number }>,
) {
  const strips = zoneStripsForField(field, fieldAcres, zones);
  const covered = new Set<number>();
  let overlaps = 0;
  let coveredRows = 0;
  for (const zone of zones) {
    for (const strip of strips[zone.id] ?? []) {
      coveredRows += strip.rows;
      for (let row = strip.startRow; row < strip.startRow + strip.rows; row += 1) {
        if (covered.has(row)) overlaps += 1;
        covered.add(row);
      }
    }
  }
  const rowsByZone = Object.fromEntries(
    zones.map((zone) => [zone.id, (strips[zone.id] ?? []).map((strip) => strip.rows)]),
  );
  return {
    label,
    fieldRows: field.grid.rows,
    fieldCols: field.grid.cols,
    fieldAcres,
    zones,
    strips,
    rowsByZone,
    coveredRows,
    coveredDistinctRows: covered.size,
    uncoveredRows: field.grid.rows - covered.size,
    overlaps,
  };
}

const proportional = describe(
  '70/30 full field (64 rows)',
  gridOf(128, 64),
  40,
  [
    { id: 'Z-01', acres: 28 },
    { id: 'Z-02', acres: 12 },
  ],
);

const tenRows = describe(
  '70/30 full field (10 rows)',
  gridOf(100, 10),
  40,
  [
    { id: 'Z-01', acres: 28 },
    { id: 'Z-02', acres: 12 },
  ],
);

const headland = describe(
  'headland 36/40 acres (64 rows)',
  gridOf(128, 64),
  40,
  [
    { id: 'Z-01', acres: 28 },
    { id: 'Z-02', acres: 8 },
  ],
);

const squeezed = describe(
  'squeezed zone 39.9/0.1 acres (64 rows)',
  gridOf(128, 64),
  40,
  [
    { id: 'Z-01', acres: 39.9 },
    { id: 'Z-02', acres: 0.1 },
  ],
);

let overflowThrows = false;
let overflowMessage: string | null = null;
try {
  zoneStripsForField(gridOf(128, 64), 40, [
    { id: 'Z-01', acres: 30 },
    { id: 'Z-02', acres: 20 },
  ]);
} catch (error) {
  overflowThrows = true;
  overflowMessage = error instanceof Error ? error.message : String(error);
}

// Cell addressing + zoneMean: value encodes its linear index.
const addressed = gridOf(100, 10);
const cols = addressed.grid.cols;
for (let row = 0; row < addressed.grid.rows; row += 1) {
  for (let col = 0; col < cols; col += 1) {
    addressed.layers.moistureMm[row * cols + col] = row * cols + col;
  }
}
const addressedStrips = zoneStripsForField(addressed, 40, [
  { id: 'Z-01', acres: 37.5 },
  { id: 'Z-02', acres: 2.5 },
]);
const firstStrip = addressedStrips['Z-01']?.[0];
const firstMean = zoneMean(addressed, 'moistureMm', addressedStrips['Z-01'] ?? []);
const directCells: number[] = [];
if (firstStrip !== undefined) {
  for (let row = firstStrip.startRow; row < firstStrip.startRow + firstStrip.rows; row += 1) {
    for (let col = firstStrip.startCol; col < firstStrip.startCol + firstStrip.cols; col += 1) {
      directCells.push(row * cols + col);
    }
  }
}
const directMean =
  directCells.reduce((sum, cellIndex) => sum + cellIndex, 0) / directCells.length;
const emptyZoneMean = zoneMean(addressed, 'moistureMm', []);

// Hash coverage: flipping a strip cell must change the raster digest.
const beforeHash = hashCells(addressed.grid, [addressed.layers.moistureMm]);
const stripCell = directCells.length > 0 ? directCells[0]! : 0;
addressed.layers.moistureMm[stripCell] = -12345;
const afterHash = hashCells(addressed.grid, [addressed.layers.moistureMm]);

// Zero-row zone neutrality in qDayRollup and fieldRollup.
const rollup = qDayRollup({
  cellsByZone: { 'Z-01': [0.2, 0.2], 'Z-02': [] },
  zoneAcres: { 'Z-01': 39.9, 'Z-02': 0.1 },
});
const fieldRollupValue = fieldRollup([0.2, 1], [39.9, 0.1]);
const allEmpty = qDayRollup({
  cellsByZone: { 'Z-01': [] },
  zoneAcres: { 'Z-01': 10 },
});

console.log(
  JSON.stringify(
    {
      proportional,
      tenRows,
      headland,
      squeezed,
      overflow: { throws: overflowThrows, message: overflowMessage },
      addressing: {
        strip: firstStrip ?? null,
        firstCellIndex: directCells[0] ?? null,
        lastCellIndex: directCells[directCells.length - 1] ?? null,
        zoneMean: firstMean,
        directMean,
        matchesDirect: Math.abs(firstMean - directMean) < 1e-9,
        emptyZoneMean,
      },
      hashing: {
        stripCell,
        beforeHash,
        afterHash,
        changesWhenStripCellChanges: beforeHash !== afterHash,
      },
      neutrality: {
        qDayRollup: rollup,
        fieldRollup: fieldRollupValue,
        allEmpty,
      },
    },
    null,
    2,
  ),
);
