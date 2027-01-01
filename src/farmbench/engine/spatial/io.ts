/**
 * Snapshot / restore / headland IO for the spatial grid. Snapshot persists every
 * raster plus dirty bits so the phase snapshot and archive checksum cover the
 * grid. `zone acres < field acres` leaves headland cells unworked; `headlandMask`
 * marks them so roll-ups can exclude or down-weight them. Night-close arithmetic
 * lives in `kernels.ts#closeDayCell`; this module only serializes its result.
 */
import { coverageMetadata } from './coverage.ts';
import {
  cellIndex as cellIndexOf,
  DirtyChunks,
  type GridRef,
  hashCells,
} from './grid.ts';
import {
  allocFieldGrid,
  type FieldGrid,
  LAYER_NAMES,
  type LayerName,
  QUALITY_CHANNELS,
  type ZoneStrip,
} from './layers.ts';

// @lat: [[spatial-internals#Spatial internals#Grid IO]]
/** Structured grid snapshot exchanged between io callers. */
export interface GridSnapshot {
  readonly version: 1;
  readonly fieldId: string;
  readonly widthM: number;
  readonly heightM: number;
  readonly cellM: number;
  readonly rows: number;
  readonly cols: number;
  readonly layers: Record<string, number[]>;
  readonly tickWeight: number[];
  readonly tickWeightThermal: number[];
  readonly runningDayQ: Record<string, number[]>;
  readonly qDay: number[];
  readonly dirtyBits: number[];
  readonly fieldCapacityMm: number;
  readonly wiltingPointMm: number;
  readonly checksum: string;
  readonly checksumV2?: string;
}

const CHECKSUM_SCRATCH = new ArrayBuffer(8);
const CHECKSUM_VIEW = new DataView(CHECKSUM_SCRATCH);

/** Folds a persisted array's length and float64 values into one FNV digest. */
function foldArray(hash: number, values: ReadonlyArray<number>): number {
  let folded = (hash ^ values.length) >>> 0;
  folded = Math.imul(folded, 0x01000193) >>> 0;
  for (const value of values) {
    CHECKSUM_VIEW.setFloat64(0, value, true);
    for (let byteIndex = 0; byteIndex < 8; byteIndex += 1) {
      folded ^= CHECKSUM_VIEW.getUint8(byteIndex);
      folded = Math.imul(folded, 0x01000193) >>> 0;
    }
  }
  return folded >>> 0;
}

/** Digest over every persisted array: rasters, weights, accumulators, qDay and dirty bits. */
export function gridSnapshotChecksumV2(snapshot: GridSnapshot): string {
  let hash = 0x811c9dc5;
  for (const name of LAYER_NAMES) {
    hash = foldArray(hash, snapshot.layers[name] ?? []);
  }
  hash = foldArray(hash, snapshot.tickWeight);
  hash = foldArray(hash, snapshot.tickWeightThermal);
  for (const channel of QUALITY_CHANNELS) {
    hash = foldArray(hash, snapshot.runningDayQ[channel] ?? []);
  }
  hash = foldArray(hash, snapshot.qDay);
  hash = foldArray(hash, snapshot.dirtyBits);
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** Serializes a field grid + dirty bits with an FNV checksum over rasters. */
export function snapshotGrid(
  field: FieldGrid,
  dirty: DirtyChunks,
): GridSnapshot {
  const layers = {} as Record<string, number[]>;
  for (const name of LAYER_NAMES) {
    layers[name] = Array.from(field.layers[name]);
  }
  const runningDayQ = {} as Record<string, number[]>;
  for (const channel of QUALITY_CHANNELS) {
    runningDayQ[channel] = Array.from(field.runningDayQ[channel]);
  }
  const partial = {
    version: 1 as const,
    fieldId: field.grid.fieldId,
    widthM: field.grid.widthM,
    heightM: field.grid.heightM,
    cellM: field.grid.cellM,
    rows: field.grid.rows,
    cols: field.grid.cols,
    layers,
    tickWeight: Array.from(field.tickWeight),
    tickWeightThermal: Array.from(field.tickWeightThermal),
    runningDayQ,
    qDay: Array.from(field.qDay),
    dirtyBits: Array.from(dirty.snapshot()),
    fieldCapacityMm: field.fieldCapacityMm,
    wiltingPointMm: field.wiltingPointMm,
    checksum: '',
  };
  const checksum = hashCells(
    field.grid,
    LAYER_NAMES.map((name) => field.layers[name as LayerName]),
  );
  return {
    ...partial,
    checksum,
    checksumV2: gridSnapshotChecksumV2({ ...partial, checksum }),
  };
}

/** Restore options: a delta-carrying record defers the raster digest to the overlay. */
export interface RestoreGridOptions {
  /**
   * When false the raster digests (`checksum` / `checksumV2`) are not compared
   * against the stored base. Delta records store the base with their dirty
   * chunk cells zeroed, so the digest only matches after the chunk deltas have
   * been overlaid; the caller must then verify it (see
   * `grid-snapshots.ts#assertRestoredGridChecksum`). Defaults to true.
   */
  readonly verifyChecksum?: boolean;
}

/** Restores a snapshot into fresh rasters; throws on checksum mismatch. */
export function restoreGrid(
  snapshot: GridSnapshot,
  options: RestoreGridOptions = {},
): {
  readonly field: FieldGrid;
  readonly dirty: DirtyChunks;
} {
  if (snapshot.version !== 1)
    throw new RangeError('unsupported grid snapshot version');
  if (snapshot.checksumV2 === undefined) {
    throw new RangeError('grid snapshot checksumV2 is required');
  }
  const verifyChecksum = options.verifyChecksum !== false;
  if (
    verifyChecksum &&
    snapshot.checksumV2 !== gridSnapshotChecksumV2(snapshot)
  ) {
    throw new RangeError('grid snapshot checksumV2 mismatch');
  }
  const field = allocFieldGrid(
    snapshot.fieldId,
    snapshot.widthM,
    snapshot.heightM,
    snapshot.cellM as 1 | 5 | 10,
    {
      nitrogenKgHa: 0,
      phosphorusKgHa: 0,
      potassiumKgHa: 0,
      ph: 7,
      organicMatterPct: 3,
      moistureMm: 0,
      fieldCapacityMm: snapshot.fieldCapacityMm,
      wiltingPointMm: snapshot.wiltingPointMm,
    },
  );
  if (snapshot.rows !== field.grid.rows || snapshot.cols !== field.grid.cols) {
    throw new RangeError('snapshot geometry does not match its dimensions');
  }
  for (const name of LAYER_NAMES) {
    const data = snapshot.layers[name];
    if (data === undefined || data.length !== field.grid.cells) {
      throw new RangeError(`snapshot layer ${name} is missing or mis-sized`);
    }
    field.layers[name].set(data);
  }
  if (snapshot.tickWeight.length !== field.grid.cells) {
    throw new RangeError('snapshot tickWeight is mis-sized');
  }
  field.tickWeight.set(snapshot.tickWeight);
  if (snapshot.tickWeightThermal.length !== field.grid.cells) {
    throw new RangeError('snapshot tickWeightThermal is mis-sized');
  }
  field.tickWeightThermal.set(snapshot.tickWeightThermal);
  for (const channel of QUALITY_CHANNELS) {
    const data = snapshot.runningDayQ[channel];
    if (data === undefined || data.length !== field.grid.cells) {
      throw new RangeError(
        `snapshot accumulator ${channel} is missing or mis-sized`,
      );
    }
    field.runningDayQ[channel].set(data);
  }
  if (snapshot.qDay.length !== field.grid.cells) {
    throw new RangeError('snapshot qDay is mis-sized');
  }
  field.qDay.set(snapshot.qDay);
  const dirty = new DirtyChunks(field.grid.chunks);
  dirty.restore(Uint8Array.from(snapshot.dirtyBits));
  if (verifyChecksum) {
    const checksum = hashCells(
      field.grid,
      LAYER_NAMES.map((name) => field.layers[name as LayerName]),
    );
    if (checksum !== snapshot.checksum) {
      throw new RangeError('grid snapshot checksum mismatch');
    }
  }
  return { field, dirty };
}

/**
 * Headland mask: 1 for cells inside worked zone strips, 0 for headland /
 * unworked cells (`zone acres < field acres`). Roll-ups weight by this mask.
 */
export function headlandMask(
  grid: GridRef,
  worked: Float32Array,
): Float32Array {
  if (worked.length !== grid.cells) {
    throw new RangeError('worked mask length must equal grid cell count');
  }
  return worked.slice();
}

/** Masked mean of a layer over worked cells only (headland excluded). */
export function workedMean(data: Float32Array, worked: Float32Array): number {
  if (data.length !== worked.length) {
    throw new RangeError('data and worked mask must align');
  }
  let sum = 0;
  let count = 0;
  for (let cellIndex = 0; cellIndex < data.length; cellIndex += 1) {
    if (worked[cellIndex] === 1) {
      sum += data[cellIndex] ?? 0;
      count += 1;
    }
  }
  if (count === 0) throw new RangeError('no worked cells in mask');
  return sum / count;
}

export function headlandMaskFromZones(
  grid: GridRef,
  strips: ReadonlyArray<ZoneStrip>,
): Float32Array {
  const mask = new Float32Array(grid.cells);
  for (const strip of strips) {
    for (let rowOffset = 0; rowOffset < strip.rows; rowOffset += 1) {
      const row = strip.startRow + rowOffset;
      if (row < 0 || row >= grid.rows) continue;
      for (let colOffset = 0; colOffset < strip.cols; colOffset += 1) {
        const col = strip.startCol + colOffset;
        if (col < 0 || col >= grid.cols) continue;
        mask[cellIndexOf(grid, row, col)] = 1;
      }
    }
  }
  return mask;
}

export interface GridQualityWorkedCoverageMetadata {
  readonly workedFraction: number;
  readonly workedMeanQDay: number;
  readonly workedCells: number;
  readonly headlandCells: number;
}

export function workedCoverageRollup(
  grid: GridRef,
  strips: ReadonlyArray<ZoneStrip>,
  qDay: Float32Array,
): GridQualityWorkedCoverageMetadata {
  const mask = headlandMaskFromZones(grid, strips);
  const stats = coverageMetadata(mask);
  return {
    workedFraction: stats.workedFraction,
    workedMeanQDay: stats.workedCells === 0 ? 1 : workedMean(qDay, mask),
    workedCells: stats.workedCells,
    headlandCells: grid.cells - stats.workedCells,
  };
}
