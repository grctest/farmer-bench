/**
 * Grid truth-engine indexing (spatial simulation — realism/02).
 *
 * Square-metre raster truth per field: `GridRef` maps metres to cells,
 * cells to 64x64-cell chunks, and chunks to dirty bits. All math is pure
 * integer index arithmetic; no RNG and no allocation happen here.
 *
 * RNG rule (02 section 3): every stochastic grid draw is keyed by
 * `(stream, day, phase, index)` where phase embeds
 * `grid/<fieldId>/chunk/<chunkId>` and index embeds the in-chunk cell
 * offset. Worker count and iteration order must never change results, so
 * every cross-chunk reduction sorts by chunk id first.
 */
import { planGridShards } from './parallel/shards.ts';

// @lat: [[spatial-realism#Spatial realism#Grid truth]]
export const CHUNK_CELLS = 64;

/** Named cell m variant used across grid. */
export type CellM = 1 | 5 | 10;

/** Structured grid ref exchanged between grid callers. */
export interface GridRef {
  readonly fieldId: string;
  /** Width of the field in metres (east-west). */
  readonly widthM: number;
  /** Height of the field in metres (north-south). */
  readonly heightM: number;
  /** Cell edge length in metres. Same code path for 1, 5 and 10. */
  readonly cellM: CellM;
  /** Columns of cells (`ceil(widthM / cellM)`). */
  readonly cols: number;
  /** Rows of cells (`ceil(heightM / cellM)`). */
  readonly rows: number;
  /** Number of cells (`rows * cols`). */
  readonly cells: number;
  /** Chunk columns (`ceil(cols / 64)`). */
  readonly chunkCols: number;
  /** Chunk rows (`ceil(rows / 64)`). */
  readonly chunkRows: number;
  /** Number of chunks (`chunkRows * chunkCols`). */
  readonly chunks: number;
}

/**
 * Single source of grid geometry. Every caller (alloc, LOD estimate,
 * persistence, scenario gridRef) derives cell counts from this function so
 * rasters are never reallocated because two formulas rounded differently.
 */
export function gridGeometryFor(
  widthM: number,
  heightM: number,
  cellM: CellM,
): {
  readonly cols: number;
  readonly rows: number;
  readonly cells: number;
  readonly chunkCols: number;
  readonly chunkRows: number;
  readonly chunks: number;
} {
  if (!Number.isFinite(widthM) || widthM <= 0) {
    throw new RangeError('widthM must be a positive finite number');
  }
  if (!Number.isFinite(heightM) || heightM <= 0) {
    throw new RangeError('heightM must be a positive finite number');
  }
  if (cellM !== 1 && cellM !== 5 && cellM !== 10) {
    throw new RangeError('cellM must be 1, 5 or 10');
  }
  const cols = Math.max(1, Math.ceil(widthM / cellM));
  const rows = Math.max(1, Math.ceil(heightM / cellM));
  const chunkCols = Math.ceil(cols / CHUNK_CELLS);
  const chunkRows = Math.ceil(rows / CHUNK_CELLS);
  return {
    cols,
    rows,
    cells: rows * cols,
    chunkCols,
    chunkRows,
    chunks: chunkRows * chunkCols,
  };
}

/** Builds a grid reference for a rectangular field. */
export function createGridRef(
  fieldId: string,
  widthM: number,
  heightM: number,
  cellM: CellM,
): GridRef {
  if (fieldId.length === 0) {
    throw new RangeError('fieldId must not be empty');
  }
  const geometry = gridGeometryFor(widthM, heightM, cellM);
  return { fieldId, widthM, heightM, cellM, ...geometry };
}

/** Linear cell index for `(row, col)`: `cellIndex = r * W + c`. */
export function cellIndex(grid: GridRef, row: number, col: number): number {
  if (
    !Number.isInteger(row) ||
    row < 0 ||
    row >= grid.rows ||
    !Number.isInteger(col) ||
    col < 0 ||
    col >= grid.cols
  ) {
    throw new RangeError(`cell (${row}, ${col}) is outside the grid`);
  }
  return row * grid.cols + col;
}

/** Chunk id for a linear cell index. */
export function chunkOfCell(grid: GridRef, cellIndex: number): number {
  if (
    !Number.isInteger(cellIndex) ||
    cellIndex < 0 ||
    cellIndex >= grid.cells
  ) {
    throw new RangeError('cell index is outside the grid');
  }
  const row = Math.floor(cellIndex / grid.cols);
  const col = cellIndex % grid.cols;
  return (
    Math.floor(row / CHUNK_CELLS) * grid.chunkCols +
    Math.floor(col / CHUNK_CELLS)
  );
}

/** In-chunk cell offset (0..4095) for a linear cell index. */
export function cellOffsetInChunk(grid: GridRef, cellIndex: number): number {
  if (
    !Number.isInteger(cellIndex) ||
    cellIndex < 0 ||
    cellIndex >= grid.cells
  ) {
    throw new RangeError('cell index is outside the grid');
  }
  const row = Math.floor(cellIndex / grid.cols);
  const col = cellIndex % grid.cols;
  return (row % CHUNK_CELLS) * CHUNK_CELLS + (col % CHUNK_CELLS);
}

/** Canonical RNG phase coordinate for a chunk: embeds field + chunk. */
export function chunkPhase(grid: GridRef, chunkId: number): string {
  if (!Number.isInteger(chunkId) || chunkId < 0 || chunkId >= grid.chunks) {
    throw new RangeError('chunk id is outside the grid');
  }
  return `grid/${grid.fieldId}/chunk/${chunkId}`;
}

/**
 * Canonical RNG index for a cell: chunk-local offset salted per layer-use.
 * Callers pass a distinct small `salt` per draw purpose so draws for
 * different layers never share a counter address.
 */
export function cellRngIndex(
  grid: GridRef,
  cellIndex: number,
  salt: number,
): number {
  if (!Number.isInteger(salt) || salt < 0 || salt > 255) {
    throw new RangeError('salt must be an integer in [0, 255]');
  }
  return cellOffsetInChunk(grid, cellIndex) * 256 + salt;
}

/** First cell index owned by a chunk (chunks are row-major strips). */
export function chunkCellRange(
  grid: GridRef,
  chunkId: number,
): {
  readonly startRow: number;
  readonly startCol: number;
  readonly rows: number;
  readonly cols: number;
} {
  if (!Number.isInteger(chunkId) || chunkId < 0 || chunkId >= grid.chunks) {
    throw new RangeError('chunk id is outside the grid');
  }
  const chunkRow = Math.floor(chunkId / grid.chunkCols);
  const chunkCol = chunkId % grid.chunkCols;
  const startRow = chunkRow * CHUNK_CELLS;
  const startCol = chunkCol * CHUNK_CELLS;
  return {
    startRow,
    startCol,
    rows: Math.min(CHUNK_CELLS, grid.rows - startRow),
    cols: Math.min(CHUNK_CELLS, grid.cols - startCol),
  };
}

/** Iterates linear cell indices of a chunk in row-major (sorted) order. */
export function* cellsOfChunk(
  grid: GridRef,
  chunkId: number,
): Generator<number, void, void> {
  const range = chunkCellRange(grid, chunkId);
  for (let rowIndex = 0; rowIndex < range.rows; rowIndex += 1) {
    const base = (range.startRow + rowIndex) * grid.cols + range.startCol;
    for (let colIndex = 0; colIndex < range.cols; colIndex += 1) {
      yield base + colIndex;
    }
  }
}

/**
 * Dirty-chunk bitset. Bit `k` set means chunk `k` changed this tick and
 * must be visited by kernels; clean chunks (fallow / untouched) are skipped.
 */
export class DirtyChunks {
  private readonly bits: Uint8Array;
  readonly chunks: number;

  constructor(chunks: number) {
    if (!Number.isInteger(chunks) || chunks <= 0) {
      throw new RangeError('chunks must be a positive integer');
    }
    this.chunks = chunks;
    this.bits = new Uint8Array(Math.ceil(chunks / 8));
  }

  mark(chunkId: number): void {
    if (!Number.isInteger(chunkId) || chunkId < 0 || chunkId >= this.chunks) {
      throw new RangeError('chunk id is outside the grid');
    }
    const byte = Math.floor(chunkId / 8);
    this.bits[byte] = ((this.bits[byte] ?? 0) | (1 << (chunkId % 8))) & 0xff;
  }

  clear(chunkId: number): void {
    if (!Number.isInteger(chunkId) || chunkId < 0 || chunkId >= this.chunks) {
      throw new RangeError('chunk id is outside the grid');
    }
    const byte = Math.floor(chunkId / 8);
    this.bits[byte] = (this.bits[byte] ?? 0) & ~(1 << (chunkId % 8)) & 0xff;
  }

  isDirty(chunkId: number): boolean {
    if (!Number.isInteger(chunkId) || chunkId < 0 || chunkId >= this.chunks) {
      throw new RangeError('chunk id is outside the grid');
    }
    return (
      ((this.bits[Math.floor(chunkId / 8)] ?? 0) & (1 << (chunkId % 8))) !== 0
    );
  }

  markAll(): void {
    this.bits.fill(0xff);
  }

  clearAll(): void {
    this.bits.fill(0);
  }

  /** Sorted dirty chunk ids — fixed order for worker-stable reductions. */
  dirtyList(): number[] {
    const out: number[] = [];
    for (let chunkIndex = 0; chunkIndex < this.chunks; chunkIndex += 1) {
      if (this.isDirty(chunkIndex)) out.push(chunkIndex);
    }
    return out;
  }

  get dirtyCount(): number {
    return this.dirtyList().length;
  }

  snapshot(): Uint8Array {
    return this.bits.slice();
  }

  restore(bits: Uint8Array): void {
    if (bits.length !== this.bits.length) {
      throw new RangeError('dirty-bit snapshot length mismatch');
    }
    this.bits.set(bits);
  }
}

/**
 * FNV-1a 32-bit hash over Float32 rasters in fixed (sorted) chunk order.
 * Used for the 1-vs-4-vs-8-worker stability proof: chunk results are hashed
 * chunk-by-chunk in id order, so scheduling order cannot change the digest.
 *
 * Perf note (§B): one `DataView` per layer is hoisted outside the loops
 * (2.9M per-cell views → ~18). The mixed word sequence is byte-identical
 * to the per-cell-view form, so digests are unchanged — the
 * `parallel-determinism` reference hash still holds.
 */
const LITTLE_ENDIAN =
  new Uint8Array(new Uint32Array([0x01020304]).buffer)[0] === 0x04;

export function hashCells(
  grid: GridRef,
  layers: ReadonlyArray<Readonly<Float32Array>>,
  chunkIds?: ReadonlyArray<number>,
): string {
  const ordered =
    chunkIds === undefined
      ? null
      : [...chunkIds].sort(
          (lowerChunkId, higherChunkId) => lowerChunkId - higherChunkId,
        );
  let fnvHash = 0x811c9dc5;
  const mix = (word: number): void => {
    fnvHash ^= word & 0xff;
    fnvHash = Math.imul(fnvHash, 0x01000193);
    fnvHash ^= (word >>> 8) & 0xff;
    fnvHash = Math.imul(fnvHash, 0x01000193);
    fnvHash ^= (word >>> 16) & 0xff;
    fnvHash = Math.imul(fnvHash, 0x01000193);
    fnvHash ^= (word >>> 24) & 0xff;
    fnvHash = Math.imul(fnvHash, 0x01000193);
  };
  const useWords =
    LITTLE_ENDIAN &&
    layers.every((layer) => layer.byteLength >= grid.cells * 4);
  const words: Uint32Array[] = [];
  const views: DataView[] = [];
  if (useWords) {
    for (const layer of layers) {
      words.push(
        new Uint32Array(layer.buffer, layer.byteOffset, layer.byteLength / 4),
      );
    }
  } else {
    for (const layer of layers) {
      views.push(
        new DataView(layer.buffer, layer.byteOffset, layer.byteLength),
      );
    }
  }
  const visit = (cellIndex: number): void => {
    if (useWords) {
      for (let viewIndex = 0; viewIndex < words.length; viewIndex += 1) {
        mix((words[viewIndex] as Uint32Array)[cellIndex] as number);
      }
    } else {
      for (let viewIndex = 0; viewIndex < views.length; viewIndex += 1) {
        mix((views[viewIndex] as DataView).getUint32(cellIndex * 4, true));
      }
    }
  };
  if (ordered === null) {
    for (let cellIndex = 0; cellIndex < grid.cells; cellIndex += 1)
      visit(cellIndex);
  } else {
    for (const chunkId of ordered) {
      for (const cellIndex of cellsOfChunk(grid, chunkId)) visit(cellIndex);
    }
  }
  return (fnvHash >>> 0).toString(16).padStart(8, '0');
}

/** Splits chunk ids into `workers` contiguous id-ordered batches. */
export function shardChunks(
  grid: GridRef,
  workers: number,
  only?: ReadonlyArray<number>,
): number[][] {
  if (!Number.isInteger(workers) || workers < 1) {
    throw new RangeError('workers must be a positive integer');
  }
  const ids =
    only === undefined
      ? null
      : [...only].sort((lowerId, higherId) => lowerId - higherId);
  const total = ids === null ? grid.chunks : ids.length;
  const plan = planGridShards(grid.fieldId, total, workers);
  return plan.map((shard) => {
    const length = Math.max(0, shard.endCell - shard.startCell);
    return ids === null
      ? Array.from({ length }, (_, offset) => shard.startCell + offset)
      : ids.slice(shard.startCell, shard.startCell + length);
  });
}
