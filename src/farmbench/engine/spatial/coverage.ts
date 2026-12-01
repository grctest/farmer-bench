/**
 * Work-order coverage rasterizer (spatial simulation — realism/02 section 2).
 *
 * work-order coverage consumes this API: a work order's along-field intervals become a
 * per-cell worked mask. V1 models passes as rect strips (one-way passes per
 * 24 section 6.1); arbitrary polygons are deferred. Rasterizing marks the
 * touched chunks dirty so kernels skip clean chunks at tick time.
 */
import { cellIndex, chunkOfCell, DirtyChunks, type GridRef } from './grid.ts';

/** Structured pass interval exchanged between coverage callers. */
export interface PassInterval {
  /** Cross-field pass offset in metres from the west edge. */
  readonly startM: number;
  /** Pass width in metres (implement width). */
  readonly widthM: number;
  /** Along-field progress in metres from the south edge. */
  readonly progressM: number;
  /** Along-field extent in metres (full length when complete). */
  readonly lengthM: number;
}

// @lat: [[spatial-internals#Spatial internals#Coverage masks]]
/**
 * Rasterizes pass intervals into `mask` (1 = worked, accumulates with
 * `add`). Returns the number of newly worked cells. Marks every touched
 * chunk dirty. Pure index math — no RNG.
 */
export function rasterizePasses(
  grid: GridRef,
  passes: ReadonlyArray<PassInterval>,
  mask: Float32Array,
  dirty: DirtyChunks,
  add = false,
): number {
  if (mask.length !== grid.cells) {
    throw new RangeError('mask length must equal grid cell count');
  }
  let newlyWorked = 0;
  for (const pass of passes) {
    const col0 = Math.max(0, Math.floor(pass.startM / grid.cellM));
    const col1 = Math.min(
      grid.cols - 1,
      Math.ceil((pass.startM + pass.widthM) / grid.cellM) - 1,
    );
    const row0 = Math.max(0, Math.floor(pass.progressM / grid.cellM));
    const row1 = Math.min(
      grid.rows - 1,
      Math.ceil((pass.progressM + pass.lengthM) / grid.cellM) - 1,
    );
    if (col1 < col0 || row1 < row0) continue;
    for (let row = row0; row <= row1; row += 1) {
      for (let col = col0; col <= col1; col += 1) {
        const linearIndex = cellIndex(grid, row, col);
        if (!add && mask[linearIndex] === 1) continue;
        if (mask[linearIndex] !== 1) newlyWorked += 1;
        mask[linearIndex] = 1;
        dirty.mark(chunkOfCell(grid, linearIndex));
      }
    }
  }
  return newlyWorked;
}

/**
 * Builds one-way pass intervals for a full-width job (24 section 6.1:
 * `passes = ceil(field_width_m / implement_width_m)`). Progress caps each
 * pass at `progressM` metres along the field.
 */
export function fullCoverPasses(
  grid: GridRef,
  implementWidthM: number,
  progressM: number,
): PassInterval[] {
  if (!Number.isFinite(implementWidthM) || implementWidthM <= 0) {
    throw new RangeError('implement width must be positive');
  }
  const passes: PassInterval[] = [];
  for (let startM = 0; startM < grid.widthM; startM += implementWidthM) {
    passes.push({
      startM,
      widthM: Math.min(implementWidthM, grid.widthM - startM),
      progressM: 0,
      lengthM: Math.max(0, Math.min(grid.heightM, progressM)),
    });
  }
  return passes;
}

/** Fraction of field cells worked (headland = 1 - worked where unworked). */
export function workedFraction(mask: Float32Array): number {
  if (mask.length === 0) return 0;
  let worked = 0;
  for (let cellIndex = 0; cellIndex < mask.length; cellIndex += 1) {
    if (mask[cellIndex] === 1) worked += 1;
  }
  return worked / mask.length;
}

export interface CoverageMetadata {
  readonly workedFraction: number;
  readonly workedCells: number;
}

export function coverageMetadata(
  maskOrGrid: Float32Array | GridRef,
): CoverageMetadata {
  const mask =
    maskOrGrid instanceof Float32Array
      ? maskOrGrid
      : fullCoverMask(maskOrGrid).mask;
  const fraction = workedFraction(mask);
  return {
    workedFraction: fraction,
    workedCells: Math.round(fraction * mask.length),
  };
}

export function fullCoverMask(grid: GridRef): {
  readonly mask: Float32Array;
  readonly dirty: DirtyChunks;
  readonly metadata: CoverageMetadata;
} {
  const mask = new Float32Array(grid.cells);
  const dirty = new DirtyChunks(grid.chunks);
  rasterizePasses(
    grid,
    fullCoverPasses(grid, grid.cellM, grid.heightM),
    mask,
    dirty,
  );
  return { mask, dirty, metadata: coverageMetadata(mask) };
}

export function fullCoverCoverageMetadata(grid: GridRef): CoverageMetadata {
  return coverageMetadata(grid);
}
