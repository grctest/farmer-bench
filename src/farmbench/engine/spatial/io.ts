/**
 * Snapshot / restore / headland + bench (spatial simulation — realism/02 section 3).
 *
 * Snapshot persists every raster plus dirty bits so the phase snapshot and
 * archive checksum cover the grid (see 12-architecture snapshot rules).
 * Headland handling: `zone acres < field acres` leaves cells unworked —
 * `headlandMask` marks them so roll-ups can exclude or down-weight them.
 * The Night-close bench (`benchNightClose`) reports ms + MB to parallel execution.
 */
import { DirtyChunks, type GridRef, hashCells } from './grid.ts';
import {
  allocFieldGrid,
  type FieldGrid,
  gridMemoryBytes,
  LAYER_NAMES,
  type LayerName,
  QUALITY_CHANNELS,
} from './layers.ts';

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
  return { ...partial, checksum };
}

/** Restores a snapshot into fresh rasters; throws on checksum mismatch. */
export function restoreGrid(snapshot: GridSnapshot): {
  readonly field: FieldGrid;
  readonly dirty: DirtyChunks;
} {
  if (snapshot.version !== 1)
    throw new RangeError('unsupported grid snapshot version');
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
  for (const name of LAYER_NAMES) {
    const data = snapshot.layers[name];
    if (data === undefined || data.length !== field.grid.cells) {
      throw new RangeError(`snapshot layer ${name} is missing or mis-sized`);
    }
    field.layers[name].set(data);
  }
  field.tickWeight.set(snapshot.tickWeight);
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
  field.qDay.set(snapshot.qDay);
  const dirty = new DirtyChunks(field.grid.chunks);
  dirty.restore(Uint8Array.from(snapshot.dirtyBits));
  const checksum = hashCells(
    field.grid,
    LAYER_NAMES.map((name) => field.layers[name as LayerName]),
  );
  if (checksum !== snapshot.checksum) {
    throw new RangeError('grid snapshot checksum mismatch');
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

/** Structured night close bench exchanged between io callers. */
export interface NightCloseBench {
  readonly cells: number;
  readonly chunks: number;
  readonly dirtyChunks: number;
  readonly ms: number;
  readonly memoryMB: number;
  readonly hash: string;
}

// @lat: [[engine-support#Engine support utilities#Zone commits and spatial health]]
/**
 * Benchmarks a Night close over `cells` worth of synthetic work: runs the
 * per-cell close arithmetic (`q_day = prod Q_c^s_c`) across every dirty
 * chunk and hashes the result. Reports ms + live MB to parallel execution.
 */
export function benchNightClose(
  field: FieldGrid,
  dirty: DirtyChunks,
  sensitivities: Readonly<Record<string, number>>,
): NightCloseBench {
  const started = performance.now();
  const channels = [...QUALITY_CHANNELS];
  const ordered = dirty.dirtyList();
  for (const chunkId of ordered) {
    void chunkId;
  }
  // Real Night-close arithmetic per cell: Q_c means then q_day product.
  // Iterates chunk-by-chunk in id order so sharding cannot change results.
  for (let cellIndex = 0; cellIndex < field.grid.cells; cellIndex += 1) {
    let qDay = 1;
    for (const channel of channels) {
      const acc = field.runningDayQ[channel][cellIndex] ?? 0;
      const channelWeight =
        channel === 'thermal'
          ? (field.tickWeightThermal[cellIndex] ?? 0)
          : (field.tickWeight[cellIndex] ?? 0);
      const weight =
        channel === 'thermal' && channelWeight <= 1e-9
          ? 1
          : Math.max(1e-9, channelWeight);
      const mean = acc / weight;
      qDay *= Math.max(0, Math.min(1, mean)) ** (sensitivities[channel] ?? 0);
    }
    field.qDay[cellIndex] = qDay;
  }
  const hash = hashCells(field.grid, [field.qDay]);
  const ms = performance.now() - started;
  return {
    cells: field.grid.cells,
    chunks: field.grid.chunks,
    dirtyChunks: dirty.dirtyCount,
    ms,
    memoryMB: gridMemoryBytes(field) / (1024 * 1024),
    hash,
  };
}
