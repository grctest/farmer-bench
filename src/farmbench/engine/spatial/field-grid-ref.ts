/**
 * Single builder for the state-level raster grid reference stored on fields.
 * Spatial grid cells use the pure geometry helper so every caller allocates
 * the same raster dimensions from one rounding rule.
 */
import type { GridRef, SpatialCellM } from '../state/realism-contracts.ts';
import { gridGeometryFor } from './grid.ts';

/** Builds the grid reference persisted on a field. */
export function buildFieldGridRef(input: {
  readonly fieldId: string;
  readonly widthM: number;
  readonly lengthM: number;
  readonly cellM?: SpatialCellM;
}): GridRef {
  const cellM = input.cellM ?? 1;
  if (cellM !== 1 && cellM !== 5 && cellM !== 10) {
    throw new RangeError('grid cellM must be one of 1, 5, 10.');
  }
  if (
    !Number.isFinite(input.widthM) ||
    input.widthM <= 0 ||
    !Number.isFinite(input.lengthM) ||
    input.lengthM <= 0
  ) {
    throw new RangeError('field dimensions must be finite and positive');
  }
  const geometry = gridGeometryFor(input.widthM, input.lengthM, cellM);
  return {
    fieldId: input.fieldId,
    cellM,
    originEastingM: 0,
    originNorthingM: 0,
    widthCells: geometry.cols,
    heightCells: geometry.rows,
    chunkCells: 64,
  };
}
