/**
 * SoA raster layers: one `Float32Array` per layer per field, indexed by
 * `grid.cellIndex` in row-major order. Six tick-level quality accumulators
 * close to `q_day` per cell at Night only.
 */
import { uniform } from '../../core/rng.ts';
import {
  type CellM,
  cellRngIndex,
  cellsOfChunk,
  chunkPhase,
  createGridRef,
  type GridRef,
} from './grid.ts';
import {
  type LodEstimateParityNote,
  lodEstimateParityNote,
} from './parallel/lod.ts';

// @lat: [[spatial-realism#Spatial realism#Grid truth]]
/** Shared quality channels constant used across layers calculations. */
export const QUALITY_CHANNELS = [
  'water',
  'nutrient',
  'thermal',
  'pest',
  'physical',
  'management',
] as const;

/** Named quality channel variant used across layers. */
export type QualityChannel = (typeof QUALITY_CHANNELS)[number];

/** Layer names in allocation order (q-channels last). */
export const LAYER_NAMES = [
  'nitrogenKgHa',
  'phosphorusKgHa',
  'potassiumKgHa',
  'ph',
  'organicMatterPct',
  'moistureMm',
  'compaction01',
  'emergence01',
  'gddAccum',
  'sprayDeposit',
  'weedSeedbank01',
  'damage01',
  'qWater',
  'qNutrient',
  'qThermal',
  'qPest',
  'qPhysical',
  'qManagement',
] as const;

/** Named layer name variant used across layers. */
export type LayerName = (typeof LAYER_NAMES)[number];

/** Shared quality layer constant used across layers calculations. */
export const QUALITY_LAYER: Readonly<Record<QualityChannel, LayerName>> = {
  water: 'qWater',
  nutrient: 'qNutrient',
  thermal: 'qThermal',
  pest: 'qPest',
  physical: 'qPhysical',
  management: 'qManagement',
};

/** Unit of one raster layer, as the layer inventory publishes it. */
export const LAYER_UNITS: Readonly<Record<LayerName, string>> = {
  nitrogenKgHa: 'kg/ha',
  phosphorusKgHa: 'kg/ha',
  potassiumKgHa: 'kg/ha',
  ph: 'pH',
  organicMatterPct: '%',
  moistureMm: 'mm',
  compaction01: '0-1',
  emergence01: '0-1',
  gddAccum: 'GDD',
  sprayDeposit: 'x label',
  weedSeedbank01: '0-1',
  damage01: '0-1',
  qWater: '0-1',
  qNutrient: '0-1',
  qThermal: '0-1',
  qPest: '0-1',
  qPhysical: '0-1',
  qManagement: '0-1',
};

/**
 * Layers the default tick advances from its own per-cell inputs (see
 * `updateDirtyChunks` in `grid-tick.ts`). Everything else is allocated,
 * seeded, hashed and snapshotted but only advances when a run opts into the
 * reserved-raster-kernel seam, so the inventory can label it rather than show
 * a seed value as live.
 */
export const DEFAULT_ADVANCED_LAYERS: readonly LayerName[] = [
  'nitrogenKgHa',
  'phosphorusKgHa',
  'potassiumKgHa',
  'ph',
  'organicMatterPct',
  'moistureMm',
  'compaction01',
  'gddAccum',
  'sprayDeposit',
  'damage01',
];

/** Min and max of one layer across every cell. */
export interface LayerExtent {
  readonly min: number;
  readonly max: number;
}

/**
 * Min/max over one layer in a single pass. A flat layer has min = max, so a
 * uniform field never reads as a range it does not have; an empty layer is
 * zero on both ends rather than an infinity.
 */
export function layerExtent(data: Float32Array): LayerExtent {
  if (data.length === 0) return { min: 0, max: 0 };
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (let cellIndex = 0; cellIndex < data.length; cellIndex += 1) {
    const value = data[cellIndex] ?? 0;
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return { min, max };
}

/** Structured alloc soils exchanged between layers callers. */
export interface AllocSoils {
  readonly nitrogenKgHa: number;
  readonly phosphorusKgHa: number;
  readonly potassiumKgHa: number;
  readonly ph: number;
  readonly organicMatterPct: number;
  readonly moistureMm: number;
  readonly fieldCapacityMm: number;
  readonly wiltingPointMm: number;
}

/** A field's full raster store: SoA Float32 layers + shared soil scalars. */
export interface FieldGrid {
  readonly grid: GridRef;
  readonly layers: Record<LayerName, Float32Array>;
  /** Per-tick weight accumulators for the Night close (thermal uses GDD). */
  readonly tickWeight: Float32Array;
  readonly tickWeightThermal: Float32Array;
  readonly runningDayQ: Record<QualityChannel, Float32Array>;
  /** Closed daily quality per cell for the current day. */
  qDay: Float32Array;
  fieldCapacityMm: number;
  wiltingPointMm: number;
}

/** Allocates zeroed rasters for a field. No RNG here (see `seedSoils`). */
export function allocFieldGrid(
  fieldId: string,
  widthM: number,
  heightM: number,
  cellM: CellM,
  soils: AllocSoils,
): FieldGrid {
  const grid = createGridRef(fieldId, widthM, heightM, cellM);
  const layers = {} as Record<LayerName, Float32Array>;
  for (const name of LAYER_NAMES) {
    layers[name] = new Float32Array(grid.cells);
  }
  layers.nitrogenKgHa.fill(soils.nitrogenKgHa);
  layers.phosphorusKgHa.fill(soils.phosphorusKgHa);
  layers.potassiumKgHa.fill(soils.potassiumKgHa);
  layers.ph.fill(soils.ph);
  layers.organicMatterPct.fill(soils.organicMatterPct);
  layers.moistureMm.fill(soils.moistureMm);
  const runningDayQ = {} as Record<QualityChannel, Float32Array>;
  for (const channel of QUALITY_CHANNELS) {
    runningDayQ[channel] = new Float32Array(grid.cells);
  }
  return {
    grid,
    layers,
    tickWeight: new Float32Array(grid.cells),
    tickWeightThermal: new Float32Array(grid.cells),
    runningDayQ,
    qDay: new Float32Array(grid.cells).fill(1),
    fieldCapacityMm: soils.fieldCapacityMm,
    wiltingPointMm: soils.wiltingPointMm,
  };
}

/**
 * Seeds per-cell soil noise at scenario build. Draws are keyed by
 * `(grid.soil, day 0, chunk phase, cell index + salt)` — never by iteration
 * order, never `Math.random`. Uniform input, so every chunk is reproducible
 * alone or under any worker sharding.
 */
export function seedSoils(
  field: FieldGrid,
  seed: string,
  nitrogenSpreadKgHa: number,
  moistureSpreadMm: number,
): void {
  const { grid, layers } = field;
  for (let chunkId = 0; chunkId < grid.chunks; chunkId += 1) {
    const phase = chunkPhase(grid, chunkId);
    for (const idx of cellsOfChunk(grid, chunkId)) {
      const saltBase = cellRngIndex(grid, idx, 0);
      const nNoise = uniform(seed, 'grid.soil', 0, phase, saltBase + 1) - 0.5;
      const mNoise = uniform(seed, 'grid.soil', 0, phase, saltBase + 2) - 0.5;
      const nLayer = layers.nitrogenKgHa;
      const mLayer = layers.moistureMm;
      nLayer[idx] = (nLayer[idx] ?? 0) + nNoise * 2 * nitrogenSpreadKgHa;
      mLayer[idx] = Math.max(
        0,
        (mLayer[idx] ?? 0) + mNoise * 2 * moistureSpreadMm,
      );
    }
  }
}

/** Reads one cell of every layer (diagnostics / roll-up input). */
export function readCell(
  field: FieldGrid,
  idx: number,
): Record<LayerName, number> {
  if (!Number.isInteger(idx) || idx < 0 || idx >= field.grid.cells) {
    throw new RangeError('cell index is outside the grid');
  }
  const out = {} as Record<LayerName, number>;
  for (const name of LAYER_NAMES) {
    out[name] = field.layers[name][idx] ?? 0;
  }
  return out;
}

/** Zone described as row-major cell-range strips (V1 rectangles). */
export interface ZoneStrip {
  readonly startRow: number;
  readonly startCol: number;
  readonly rows: number;
  readonly cols: number;
}

/**
 * Mean of one raster over zone strips; empty strips are neutral (1). Shared
 * by the named layers and the `qDay` close raster, which is not a `LayerName`
 * but rolls up through the same strip geometry.
 */
export function zoneMeanOf(
  data: Float32Array,
  rows: number,
  cols: number,
  strips: ReadonlyArray<ZoneStrip>,
): number {
  let sum = 0;
  let count = 0;
  for (const strip of strips) {
    for (let rowIndex = 0; rowIndex < strip.rows; rowIndex += 1) {
      const row = strip.startRow + rowIndex;
      if (row < 0 || row >= rows) continue;
      for (let colIndex = 0; colIndex < strip.cols; colIndex += 1) {
        const col = strip.startCol + colIndex;
        if (col < 0 || col >= cols) continue;
        sum += data[row * cols + col] ?? 0;
        count += 1;
      }
    }
  }
  if (count === 0) return 1;
  return sum / count;
}

/** Mean of a layer over zone strips; empty strips are neutral (1), like `qDayRollup`. */
export function zoneMean(
  field: FieldGrid,
  layer: LayerName,
  strips: ReadonlyArray<ZoneStrip>,
): number {
  return zoneMeanOf(
    field.layers[layer],
    field.grid.rows,
    field.grid.cols,
    strips,
  );
}

/**
 * Field roll-up: acres-weighted mean of zone means (02 section 2).
 * Zones carry their acreage; weights need not sum to the field.
 */
export function fieldRollup(
  zoneMeans: ReadonlyArray<number>,
  zoneAcres: ReadonlyArray<number>,
): number {
  if (zoneMeans.length !== zoneAcres.length || zoneMeans.length === 0) {
    throw new RangeError('zone means and acres must be non-empty and aligned');
  }
  let sum = 0;
  let acres = 0;
  for (let zoneIndex = 0; zoneIndex < zoneMeans.length; zoneIndex += 1) {
    const acresI = zoneAcres[zoneIndex] ?? 0;
    sum += (zoneMeans[zoneIndex] ?? 0) * acresI;
    acres += acresI;
  }
  if (acres <= 0) throw new RangeError('total zone acres must be positive');
  return sum / acres;
}

/** Mean of a layer over the whole field (1-zone roll-up). */
export function fieldMean(field: FieldGrid, layer: LayerName): number {
  const data = field.layers[layer];
  let sum = 0;
  for (let cellIndex = 0; cellIndex < data.length; cellIndex += 1)
    sum += data[cellIndex] ?? 0;
  return data.length === 0 ? 0 : sum / data.length;
}

/**
 * LOD resample: box-average a layer to a coarser cell size. Same code path
 * as the live grid (different stride only), used for the 5m/10m fallback
 * and for observer thumbnails. Target must be an integer multiple of source.
 *
 * @intentional-unwired no live caller: the LOD ladder downgrades before
 * allocation (`decideLOD`), so the resample helper is public API exercised by
 * tests only; `lat.md/spatial-internals.md#Level of detail` records this.
 */
export function resampleLayer(
  data: Float32Array,
  srcRows: number,
  srcCols: number,
  factor: number,
): {
  readonly data: Float32Array;
  readonly rows: number;
  readonly cols: number;
} {
  if (!Number.isInteger(factor) || factor < 1) {
    throw new RangeError('LOD factor must be a positive integer');
  }
  if (data.length !== srcRows * srcCols) {
    throw new RangeError('layer dimensions do not match data length');
  }
  const rows = Math.ceil(srcRows / factor);
  const cols = Math.ceil(srcCols / factor);
  const out = new Float32Array(rows * cols);
  const count = new Float32Array(rows * cols);
  for (let rowIndex = 0; rowIndex < srcRows; rowIndex += 1) {
    for (let colIndex = 0; colIndex < srcCols; colIndex += 1) {
      const targetOffset =
        Math.floor(rowIndex / factor) * cols + Math.floor(colIndex / factor);
      out[targetOffset] =
        (out[targetOffset] ?? 0) + (data[rowIndex * srcCols + colIndex] ?? 0);
      count[targetOffset] = (count[targetOffset] ?? 0) + 1;
    }
  }
  for (let cellIndex = 0; cellIndex < out.length; cellIndex += 1) {
    out[cellIndex] = (out[cellIndex] ?? 0) / Math.max(1, count[cellIndex] ?? 1);
  }
  return { data: out, rows, cols };
}

/**
 * LOD downgrade helper: averages every raster, weight and accumulator onto a
 * coarser integer-multiple `cellM` and returns an LOD parity note.
 *
 * @intentional-unwired no live caller: the tick's LOD ladder allocates at the
 * chosen `cellM` directly (`decideLOD`/`ensureFieldGrid`) instead of resampling
 * an existing raster; `lat.md/spatial-internals.md#Level of detail` records
 * that this helper has no live caller in `engine/` or `scripts/`.
 */
export function resampleFieldGridToCellM(
  field: FieldGrid,
  targetCellM: CellM,
): { readonly field: FieldGrid; readonly parity: LodEstimateParityNote } {
  const srcCellM = field.grid.cellM;
  const factor = targetCellM / srcCellM;
  if (!Number.isInteger(factor) || factor < 1) {
    throw new RangeError(
      'target cellM must be an integer multiple of source cellM',
    );
  }
  const srcRows = field.grid.rows;
  const srcCols = field.grid.cols;
  const layers = {} as Record<LayerName, Float32Array>;
  for (const name of LAYER_NAMES) {
    layers[name] = resampleLayer(
      field.layers[name],
      srcRows,
      srcCols,
      factor,
    ).data;
  }
  const tickWeight = resampleLayer(
    field.tickWeight,
    srcRows,
    srcCols,
    factor,
  ).data;
  const tickWeightThermal = resampleLayer(
    field.tickWeightThermal,
    srcRows,
    srcCols,
    factor,
  ).data;
  const runningDayQ = {} as Record<QualityChannel, Float32Array>;
  for (const channel of QUALITY_CHANNELS) {
    runningDayQ[channel] = resampleLayer(
      field.runningDayQ[channel],
      srcRows,
      srcCols,
      factor,
    ).data;
  }
  const qDay = resampleLayer(field.qDay, srcRows, srcCols, factor).data;
  const grid = createGridRef(
    field.grid.fieldId,
    field.grid.widthM,
    field.grid.heightM,
    targetCellM,
  );
  const resampled: FieldGrid = {
    grid,
    layers,
    tickWeight,
    tickWeightThermal,
    runningDayQ,
    qDay,
    fieldCapacityMm: field.fieldCapacityMm,
    wiltingPointMm: field.wiltingPointMm,
  };
  const parity = lodEstimateParityNote({
    base1mCells: field.grid.cells * srcCellM * srcCellM,
    layers: LAYER_NAMES.length + QUALITY_CHANNELS.length + 3,
    requestedCellM: targetCellM,
    maxGridMB: Number.MAX_SAFE_INTEGER,
    widthM: field.grid.widthM,
    heightM: field.grid.heightM,
  });
  return { field: resampled, parity };
}

/**
 * Approximate live memory of one field grid entry in bytes: the SoA layers,
 * weights and accumulators plus the entry-local thermal fallback arrays.
 */
export function gridMemoryBytes(field: FieldGrid): number {
  let bytes = 0;
  for (const name of LAYER_NAMES) bytes += field.layers[name].byteLength;
  bytes += field.tickWeight.byteLength + field.tickWeightThermal.byteLength;
  for (const channel of QUALITY_CHANNELS) {
    bytes += field.runningDayQ[channel].byteLength;
  }
  bytes += field.qDay.byteLength;
  // `GridFieldEntry.thermalUnweighted`/`thermalCount`: two more cell arrays.
  bytes += 2 * field.grid.cells * Float32Array.BYTES_PER_ELEMENT;
  return bytes;
}
