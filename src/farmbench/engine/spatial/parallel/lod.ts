/**
 * Auto-LOD + maxGridMB guard. If `estCells × layers × 4B > maxGridMB`,
 * escalate `cellM 1 → 5 → 10` and ALWAYS emit a briefing warning (never
 * silent). Cells at cellM m scale as base1mCells / m², using the same ceil
 * geometry as allocation (`gridGeometryFor`) when dimensions are supplied.
 */

import { gridGeometryFor } from '../grid.ts';

export type SpatialCellM = 1 | 5 | 10;

/** Structured lod input exchanged between lod callers. */
export interface LodInput {
  readonly base1mCells: number;
  readonly layers: number;
  readonly requestedCellM: SpatialCellM;
  readonly maxGridMB: number;
  /**
   * Field dimensions when known. The estimate then uses the same
   * `gridGeometryFor` ceil geometry as allocation instead of the
   * `base1mCells / m²` floor approximation.
   */
  readonly widthM?: number;
  readonly heightM?: number;
}

/** Structured lod decision exchanged between lod callers. */
export interface LodDecision {
  readonly cellM: SpatialCellM;
  readonly estCells: number;
  readonly estMB: number;
  readonly degraded: boolean;
  readonly warning: string | null;
}

/** Shared layer bytes constant used across lod calculations. */
export const LAYER_BYTES = 4;
// @lat: [[spatial-internals#Spatial internals#Level of detail]]
/** Shared default max grid mb constant used across lod calculations. */
export const DEFAULT_MAX_GRID_MB = 256;

// @lat: [[design-decisions#Design decisions#Resource discipline]]
/** Estimates grid memory for `cells × layers` Float32 rasters. */
export function estimateGridMB(cells: number, layers: number): number {
  if (!Number.isSafeInteger(cells) || cells < 0)
    throw new RangeError('cells must be a non-negative safe integer');
  if (!Number.isSafeInteger(layers) || layers < 0)
    throw new RangeError('layers must be a non-negative safe integer');
  return (cells * layers * LAYER_BYTES) / 1_048_576;
}

function cellsAt(input: LodInput, cellM: SpatialCellM): number {
  if (input.widthM !== undefined && input.heightM !== undefined) {
    return gridGeometryFor(input.widthM, input.heightM, cellM).cells;
  }
  return Math.max(1, Math.floor(input.base1mCells / (cellM * cellM)));
}

/**
 * Runtime LOD briefing line for an already-computed decision. Returns the
 * guard warning when degraded, `null` otherwise. `observe.ts` / W2-I
 * bulletins embed this verbatim in the Morning briefing so an LOD
 * downgrade is never silent (realism/08 §1). Pure string projection —
 * no state, no RNG, no wall-clock.
 */
export function lodBriefingWarning(decision: LodDecision): string | null {
  return decision.warning;
}

/**
 * Runtime LOD enforcement: resolves `decideLOD` and reports whether the
 * briefing warning must be shown; call at scenario build (before
 * `allocFieldGrid`) and re-check when layers or field count change.
 * Downgrade-only: the finest `cellM` that fits wins, and a degraded decision
 * ALWAYS carries a non-null warning.
 */
export function enforceLOD(input: LodInput): {
  readonly decision: LodDecision;
  readonly briefingWarning: string | null;
  readonly mustWarn: boolean;
} {
  const decision = decideLOD(input);
  const briefingWarning = lodBriefingWarning(decision);
  if (decision.degraded && briefingWarning === null) {
    throw new Error('LOD degraded without a briefing warning');
  }
  return { decision, briefingWarning, mustWarn: decision.warning !== null };
}

/** Picks the finest cellM whose estimate fits maxGridMB (1 → 5 → 10). */
export function decideLOD(input: LodInput): LodDecision {
  const { base1mCells, layers, requestedCellM, maxGridMB } = input;
  if (!Number.isSafeInteger(base1mCells) || base1mCells < 0) {
    throw new RangeError('base1mCells must be a non-negative safe integer');
  }
  if (!(maxGridMB > 0 && Number.isFinite(maxGridMB))) {
    throw new RangeError('maxGridMB must be a positive finite number');
  }
  const ladder: readonly SpatialCellM[] = [1, 5, 10];
  const startIdx = ladder.indexOf(requestedCellM);
  if (startIdx === -1)
    throw new RangeError('requestedCellM must be 1, 5 or 10');
  for (
    let ladderIndex = startIdx;
    ladderIndex < ladder.length;
    ladderIndex += 1
  ) {
    const cellM = ladder[ladderIndex] as SpatialCellM;
    const estCells = cellsAt(input, cellM);
    const estMB = estimateGridMB(estCells, layers);
    if (estMB <= maxGridMB || cellM === 10) {
      const degraded = cellM !== requestedCellM;
      const overBudget = estMB > maxGridMB;
      return {
        cellM,
        estCells,
        estMB,
        degraded,
        warning: degraded
          ? `LOD guard: estimated ${estimateGridMB(cellsAt(input, requestedCellM), layers).toFixed(1)}MB exceeds maxGridMB ${maxGridMB}MB; cellM ${requestedCellM}m → ${cellM}m (${estCells.toLocaleString('en-US')} cells, ${estMB.toFixed(1)}MB). Fidelity reduced — see realism/08.`
          : overBudget
            ? `LOD guard: estimated ${estMB.toFixed(1)}MB exceeds maxGridMB ${maxGridMB}MB even at cellM ${cellM}m (${estCells.toLocaleString('en-US')} cells). Fidelity reduced — see realism/08.`
            : null,
      };
    }
  }
  throw new Error('unreachable LOD ladder');
}

export interface LodEstimateParityNote {
  readonly cellM: SpatialCellM;
  readonly estimateCells: number;
  readonly allocationCells: number;
  readonly deltaCells: number;
  readonly estimateMB: number;
  readonly allocationMB: number;
}

export function lodEstimateParityNote(input: LodInput): LodEstimateParityNote {
  const decision = decideLOD(input);
  const cellM = decision.cellM;
  const estimateCells = cellsAt(input, cellM);
  const sideM = Math.max(1, Math.sqrt(input.base1mCells));
  const allocationCells =
    input.widthM !== undefined && input.heightM !== undefined
      ? gridGeometryFor(input.widthM, input.heightM, cellM).cells
      : gridGeometryFor(sideM, sideM, cellM).cells;
  return {
    cellM,
    estimateCells,
    allocationCells,
    deltaCells: allocationCells - estimateCells,
    estimateMB: estimateGridMB(estimateCells, input.layers),
    allocationMB: estimateGridMB(allocationCells, input.layers),
  };
}
