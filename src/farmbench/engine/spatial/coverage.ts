/** Work-order coverage rasterizer: a work order's along-field intervals become a per-cell worked mask. Passes are modelled as rect strips; arbitrary polygons are deferred. Rasterizing marks touched chunks dirty so kernels skip clean chunks at tick time. */
import { cellIndex, chunkOfCell, DirtyChunks, type GridRef } from './grid.ts';

export interface FieldPolygonPoint {
  readonly xM: number;
  readonly yM: number;
}

export interface FieldPolygon {
  readonly points: readonly FieldPolygonPoint[];
}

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

export function rasterizePolygon(
  grid: GridRef,
  polygon: FieldPolygon,
  mask: Float32Array,
  dirty: DirtyChunks,
): number {
  if (mask.length !== grid.cells) {
    throw new RangeError('mask length must equal grid cell count');
  }
  let newlyWorked = 0;
  for (let row = 0; row < grid.rows; row += 1) {
    const yM = (row + 0.5) * grid.cellM;
    for (let col = 0; col < grid.cols; col += 1) {
      const linearIndex = cellIndex(grid, row, col);
      if (mask[linearIndex] === 1) continue;
      const xM = (col + 0.5) * grid.cellM;
      if (!pointInFieldPolygon(xM, yM, polygon.points)) continue;
      newlyWorked += 1;
      mask[linearIndex] = 1;
      dirty.mark(chunkOfCell(grid, linearIndex));
    }
  }
  return newlyWorked;
}

/**
 * Clips an existing worked mask to an arbitrary field polygon: cells whose
 * centre falls outside the polygon are cleared (1 -> 0). Returns the number of
 * cleared cells. Used when a caller supplies a coverage polygon so progress
 * still governs how much was worked while the polygon governs the field shape.
 */
export function clipMaskToPolygon(
  grid: GridRef,
  polygon: FieldPolygon,
  mask: Float32Array,
): number {
  if (mask.length !== grid.cells) {
    throw new RangeError('mask length must equal grid cell count');
  }
  let cleared = 0;
  for (let row = 0; row < grid.rows; row += 1) {
    const yM = (row + 0.5) * grid.cellM;
    for (let col = 0; col < grid.cols; col += 1) {
      const linearIndex = cellIndex(grid, row, col);
      if (mask[linearIndex] !== 1) continue;
      const xM = (col + 0.5) * grid.cellM;
      if (pointInFieldPolygon(xM, yM, polygon.points)) continue;
      mask[linearIndex] = 0;
      cleared += 1;
    }
  }
  return cleared;
}

export function polygonWorkedFraction(
  grid: GridRef,
  polygon: FieldPolygon,
): number {
  if (grid.cells === 0) return 0;
  let inside = 0;
  for (let row = 0; row < grid.rows; row += 1) {
    const yM = (row + 0.5) * grid.cellM;
    for (let col = 0; col < grid.cols; col += 1) {
      if (pointInFieldPolygon((col + 0.5) * grid.cellM, yM, polygon.points)) {
        inside += 1;
      }
    }
  }
  return inside / grid.cells;
}

function pointInFieldPolygon(
  xM: number,
  yM: number,
  points: ReadonlyArray<FieldPolygonPoint>,
): boolean {
  let inside = false;
  let j = points.length - 1;
  for (let i = 0; i < points.length; j = i, i += 1) {
    const a = points[i];
    const b = points[j];
    if (a === undefined || b === undefined) continue;
    if (
      a.yM > yM !== b.yM > yM &&
      xM < ((b.xM - a.xM) * (yM - a.yM)) / (b.yM - a.yM) + a.xM
    ) {
      inside = !inside;
    }
  }
  return inside;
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
  for (let cell = 0; cell < mask.length; cell += 1) {
    if (mask[cell] === 1) worked += 1;
  }
  return worked / mask.length;
}

export interface CoverageMaskGeometry {
  readonly widthM: number;
  readonly lengthM: number;
  readonly polygon?: FieldPolygon;
}

export interface CoverageMetadata {
  readonly workedFraction: number;
  readonly workedCells: number;
  readonly coverageMaskGeometry?: CoverageMaskGeometry;
  readonly headlandCells?: number;
}

export function coverageMetadata(
  maskOrGrid: Float32Array | GridRef,
  geometry?: CoverageMaskGeometry,
): CoverageMetadata {
  if (!(maskOrGrid instanceof Float32Array)) {
    return fullCoverCoverageMetadata(maskOrGrid, geometry);
  }
  return metadataFromMask(maskOrGrid, geometry);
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

export function fullCoverCoverageMetadata(
  grid: GridRef,
  geometry?: CoverageMaskGeometry,
): CoverageMetadata {
  return metadataFromMask(fullCoverMask(grid).mask, geometry);
}

function metadataFromMask(
  mask: Float32Array,
  geometry?: CoverageMaskGeometry,
): CoverageMetadata {
  const fraction = workedFraction(mask);
  const workedCells = Math.round(fraction * mask.length);
  return {
    workedFraction: fraction,
    workedCells,
    ...(geometry === undefined
      ? {}
      : {
          coverageMaskGeometry: {
            widthM: geometry.widthM,
            lengthM: geometry.lengthM,
            ...(geometry.polygon === undefined
              ? {}
              : { polygon: geometry.polygon }),
          },
          headlandCells: mask.length - workedCells,
        }),
  };
}
