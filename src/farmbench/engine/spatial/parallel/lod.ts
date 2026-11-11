/**
 * Auto-LOD + maxGridMB guard (parallel execution — realism/).
 *
 * Pure helper; no engine system reads it in PRE (B wires later via RFC
 * 0001). Rule: if `estCells × layers × 4B > maxGridMB` escalate
 * `cellM 1 → 5 → 10` and ALWAYS emit a briefing warning (never silent).
 *
 * Cell-count scaling: cells at cellM m = base1mCells / m².
 */

export type SpatialCellM = 1 | 5 | 10;

export interface LodInput {
  readonly base1mCells: number;
  readonly layers: number;
  readonly requestedCellM: SpatialCellM;
  readonly maxGridMB: number;
}

export interface LodDecision {
  readonly cellM: SpatialCellM;
  readonly estCells: number;
  readonly estMB: number;
  readonly degraded: boolean;
  readonly warning: string | null;
}

export const LAYER_BYTES = 4;
export const DEFAULT_MAX_GRID_MB = 256;

/** Estimates grid memory for `cells × layers` Float32 rasters. */
export function estimateGridMB(cells: number, layers: number): number {
  if (!Number.isSafeInteger(cells) || cells < 0)
    throw new RangeError('cells must be a non-negative safe integer');
  if (!Number.isSafeInteger(layers) || layers < 0)
    throw new RangeError('layers must be a non-negative safe integer');
  return (cells * layers * LAYER_BYTES) / 1_048_576;
}

function cellsAt(base1mCells: number, cellM: SpatialCellM): number {
  return Math.max(1, Math.floor(base1mCells / (cellM * cellM)));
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
  for (let i = startIdx; i < ladder.length; i += 1) {
    const cellM = ladder[i] as SpatialCellM;
    const estCells = cellsAt(base1mCells, cellM);
    const estMB = estimateGridMB(estCells, layers);
    if (estMB <= maxGridMB || cellM === 10) {
      const degraded = cellM !== requestedCellM;
      return {
        cellM,
        estCells,
        estMB,
        degraded,
        warning: degraded
          ? `LOD guard: estimated ${estimateGridMB(cellsAt(base1mCells, requestedCellM), layers).toFixed(1)}MB exceeds maxGridMB ${maxGridMB}MB; cellM ${requestedCellM}m → ${cellM}m (${estCells.toLocaleString('en-US')} cells, ${estMB.toFixed(1)}MB). Fidelity reduced — see realism/08.`
          : null,
      };
    }
  }
  throw new Error('unreachable LOD ladder');
}
