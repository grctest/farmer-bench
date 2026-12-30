/** Probe 2: estimateGridMB + decideLOD ladder bounds and live ensureFieldGrid downgrade. */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { buildOpeningStripZonesForField } from '../../../../../src/farmbench/engine/scenario.ts';
import {
  createGridWorld,
  ensureFieldGrid,
  GRID_ESTIMATE_LAYERS,
} from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  decideLOD,
  DEFAULT_MAX_GRID_MB,
  enforceLOD,
  estimateGridMB,
  LAYER_BYTES,
  lodBriefingWarning,
} from '../../../../../src/farmbench/engine/spatial/parallel/lod.ts';

const cap = DEFAULT_MAX_GRID_MB;
const layers = GRID_ESTIMATE_LAYERS;
const maxCellsAtCap = Math.floor((cap * 1_048_576) / (layers * LAYER_BYTES));

const errors: Record<string, string> = {};
try {
  estimateGridMB(-1, layers);
} catch (error) {
  errors['negativeCells'] = error instanceof Error ? error.message : String(error);
}
try {
  estimateGridMB(10, layers + 0.5);
} catch (error) {
  errors['nonIntegerLayers'] = error instanceof Error ? error.message : String(error);
}

const atCap = decideLOD({
  base1mCells: maxCellsAtCap,
  layers,
  requestedCellM: 1,
  maxGridMB: cap,
});
const justOver = decideLOD({
  base1mCells: maxCellsAtCap + 1,
  layers,
  requestedCellM: 1,
  maxGridMB: cap,
});
const overBy5 = decideLOD({
  base1mCells: 25 * (maxCellsAtCap + 1),
  layers,
  requestedCellM: 1,
  maxGridMB: cap,
});
const overEven10 = decideLOD({
  base1mCells: 1_000_000_000,
  layers,
  requestedCellM: 1,
  maxGridMB: cap,
});
const requested5 = decideLOD({
  base1mCells: maxCellsAtCap + 1,
  layers,
  requestedCellM: 5,
  maxGridMB: cap,
});
const requested10Over = decideLOD({
  base1mCells: 1_000_000_000,
  layers,
  requestedCellM: 10,
  maxGridMB: cap,
});
const degradedDecision = { ...overBy5, degraded: true, warning: null };
let nullWarningDecision: string | null = null;
try {
  // enforceLOD calls decideLOD internally; probe the guard by giving a
  // decision-shaped input via a tiny wrapper check of lodBriefingWarning.
  nullWarningDecision = lodBriefingWarning(degradedDecision);
} catch (error) {
  nullWarningDecision = error instanceof Error ? error.message : String(error);
}
const enforced = enforceLOD({
  base1mCells: maxCellsAtCap + 1,
  layers,
  requestedCellM: 1,
  maxGridMB: cap,
});

// Live allocation path: a 1600m x 1600m field (2.56M cells at 1m = 283MB)
// must come back at 5m with a non-null warning.
const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1' });
const baseField = run.state.fields[0]!;
const bigAcres = Math.round((1600 * 1600) / 4046.8564224 * 1000) / 1000;
const bigZones = buildOpeningStripZonesForField({
  fieldId: 'F-BIG',
  acres: bigAcres,
  widthM: 1600,
});
const bigField = {
  ...baseField,
  id: 'F-BIG',
  acres: bigAcres,
  widthM: 1600,
  lengthM: 1600,
  parcelId: baseField.parcelId,
  zones: bigZones,
  zoneSoils: Object.fromEntries(bigZones.map((zone) => [zone.id, baseField.soil])),
};
const world = createGridWorld();
const entry = ensureFieldGrid({
  seed: '1',
  fieldId: bigField.id,
  widthM: bigField.widthM,
  lengthM: bigField.lengthM,
  requestedCellM: 1,
  soils: {
    nitrogenKgHa: baseField.soil.nitrogenKgHa,
    phosphorusKgHa: baseField.soil.phosphorusKgHa,
    potassiumKgHa: baseField.soil.potassiumKgHa,
    ph: baseField.soil.ph,
    organicMatterPct: baseField.soil.organicMatterPct,
    moistureMm: baseField.soil.waterMm,
    fieldCapacityMm: bigField.soil.fieldCapacityMm,
    wiltingPointMm: bigField.soil.wiltingPointMm,
  },
  world,
});

console.log(
  JSON.stringify(
    {
      layers,
      capMB: cap,
      maxCellsAtCap,
      estimateAtCapMB: estimateGridMB(maxCellsAtCap, layers),
      estimateOverCapMB: estimateGridMB(maxCellsAtCap + 1, layers),
      errors,
      ladder: {
        atCap: { cellM: atCap.cellM, degraded: atCap.degraded, warning: atCap.warning },
        justOver: {
          cellM: justOver.cellM,
          estCells: justOver.estCells,
          estMB: Number(justOver.estMB.toFixed(2)),
          degraded: justOver.degraded,
          hasWarning: justOver.warning !== null,
        },
        overBy5x: {
          cellM: overBy5.cellM,
          degraded: overBy5.degraded,
          hasWarning: overBy5.warning !== null,
        },
        overEvenAt10m: {
          cellM: overEven10.cellM,
          estCells: overEven10.estCells,
          estMB: Number(overEven10.estMB.toFixed(1)),
          degraded: overEven10.degraded,
          warning: overEven10.warning,
        },
        requested10Over: {
          cellM: requested10Over.cellM,
          degraded: requested10Over.degraded,
          warning: requested10Over.warning,
        },
        requested5OverCap: {
          cellM: requested5.cellM,
          degraded: requested5.degraded,
          warning: requested5.warning,
        },
        enforced: {
          cellM: enforced.decision.cellM,
          mustWarn: enforced.mustWarn,
          briefingWarningEqualsDecisionWarning:
            enforced.briefingWarning === enforced.decision.warning,
        },
        lodBriefingWarningOnNull: nullWarningDecision,
      },
      liveEnsureFieldGrid: {
        fieldId: entry.field.grid.fieldId,
        requestedCellM: 1,
        actualCellM: entry.cellM,
        cells: entry.field.grid.cells,
        chunks: entry.field.grid.chunks,
        lodWarning: entry.lodWarning,
        warningIsNonNull: entry.lodWarning !== null,
        estMemoryMB: Number(
          (entry.field.grid.cells * layers * LAYER_BYTES / 1_048_576).toFixed(2),
        ),
      },
    },
    null,
    2,
  ),
);
