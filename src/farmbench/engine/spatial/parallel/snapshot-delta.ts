/** Snapshot delta + compression for grids: stores only dirty chunks per tick; clean/fallow chunks are skipped by reference. Encoding is deterministic (chunks sorted ascending, raw little-endian Float32 bytes, base64 payload, FNV-1a checksum over payload plus a checksumV2 over chunk ids/geometry), with no timestamps or wall-clock. */

export interface GridDelta {
  readonly kind: 'grid-delta-v1';
  readonly cells: number;
  readonly chunkCells: number;
  readonly dirtyChunks: readonly number[];
  readonly payloadB64: string;
  readonly checksum: string;
  /** Checksum over `cells`, `chunkCells`, `dirtyChunks`, `cellM` and the payload. */
  readonly checksumV2?: string;
  /**
   * Raster cell size the delta geometry belongs to (1/5/10 m). Optional so
   * legacy flat deltas stay valid; when present it is bound into
   * `checksumV2` so a coarsened delta cannot replay at the wrong fidelity.
   */
  readonly cellM?: 1 | 5 | 10;
}

/**
 * Returns sorted dirty-chunk ids where any cell differs. Bench/test helper
 * only: live dirty tracking is the per-field `DirtyChunks` bitset the tick
 * marks (`grid-tick.ts#applyGridTickToState`), never a prev/curr raster diff.
 */
// @lat: [[spatial-internals#Spatial internals#Delta encoding]]
export function computeDirtyChunks(
  prev: Float32Array,
  curr: Float32Array,
  chunkCells: number,
): number[] {
  if (prev.length !== curr.length)
    throw new RangeError('prev/curr length mismatch');
  if (!Number.isSafeInteger(chunkCells) || chunkCells < 1)
    throw new RangeError('chunkCells must be positive');
  const dirty: number[] = [];
  const chunks = Math.ceil(curr.length / chunkCells);
  for (let chunkIndex = 0; chunkIndex < chunks; chunkIndex += 1) {
    const start = chunkIndex * chunkCells;
    const end = Math.min(start + chunkCells, curr.length);
    let changed = false;
    for (let cellIndex = start; cellIndex < end; cellIndex += 1) {
      if ((prev[cellIndex] ?? 0) !== (curr[cellIndex] ?? 0)) {
        changed = true;
        break;
      }
    }
    if (changed) dirty.push(chunkIndex);
  }
  return dirty;
}

/** Validates and sorts chunk ids for encoding (strictly ascending). */
function sortedChunkIds(
  dirtyChunks: readonly number[],
  totalCells: number,
  chunkCells: number,
): number[] {
  const sorted = [...dirtyChunks].sort(
    (lowerChunk, higherChunk) => lowerChunk - higherChunk,
  );
  const maxChunk = Math.ceil(totalCells / chunkCells);
  for (let index = 0; index < sorted.length; index += 1) {
    const chunkId = sorted[index] as number;
    if (!Number.isSafeInteger(chunkId) || chunkId < 0 || chunkId >= maxChunk) {
      throw new RangeError('delta chunk id is outside the raster');
    }
    if (index > 0 && chunkId === sorted[index - 1]) {
      throw new RangeError('delta chunk ids must be unique');
    }
  }
  return sorted;
}

/** Cells the dirty chunks pack into (edge chunk short at the raster tail). */
function packedCells(
  totalCells: number,
  chunkCells: number,
  dirtyChunks: readonly number[],
): number {
  let total = 0;
  for (const chunkId of dirtyChunks) {
    total += Math.min(chunkCells, totalCells - chunkId * chunkCells);
  }
  return total;
}

/** Encodes dirty-chunk slices (sorted) to a deterministic delta record. */
export function encodeDelta(
  curr: Float32Array,
  dirtyChunks: readonly number[],
  chunkCells: number,
  cellM?: 1 | 5 | 10,
): GridDelta {
  if (!Number.isSafeInteger(chunkCells) || chunkCells < 1)
    throw new RangeError('chunkCells must be positive');
  const sorted = sortedChunkIds(dirtyChunks, curr.length, chunkCells);
  const total = packedCells(curr.length, chunkCells, sorted);
  const packed = new Float32Array(total);
  let writeOffset = 0;
  for (const chunkId of sorted) {
    const start = chunkId * chunkCells;
    const end = Math.min(start + chunkCells, curr.length);
    for (let cellIndex = start; cellIndex < end; cellIndex += 1)
      packed[writeOffset++] = curr[cellIndex] ?? 0;
  }
  const bytes = new Uint8Array(
    packed.buffer,
    packed.byteOffset,
    packed.byteLength,
  );
  let b64 = '';
  if (typeof Buffer !== 'undefined') {
    b64 = Buffer.from(bytes).toString('base64');
  } else {
    let charBuffer = '';
    for (let byteIndex = 0; byteIndex < bytes.length; byteIndex += 1)
      charBuffer += String.fromCharCode(bytes[byteIndex] ?? 0);
    b64 = btoa(charBuffer);
  }
  return {
    kind: 'grid-delta-v1',
    cells: curr.length,
    chunkCells,
    dirtyChunks: sorted,
    payloadB64: b64,
    checksum: hashBytes(bytes),
    checksumV2: hashDeltaV2(curr.length, chunkCells, sorted, bytes, cellM),
    ...(cellM === undefined ? {} : { cellM }),
  };
}

/** Restores `base` with a delta (base is not mutated). */
export function decodeDelta(
  base: Float32Array,
  delta: GridDelta,
): Float32Array {
  if (!Number.isSafeInteger(delta.chunkCells) || delta.chunkCells < 1) {
    throw new RangeError('delta chunkCells must be a positive safe integer');
  }
  if (!Number.isSafeInteger(delta.cells) || delta.cells < 0) {
    throw new RangeError('delta cells must be a non-negative safe integer');
  }
  if (delta.cells !== base.length) throw new RangeError('delta cells mismatch');
  if (
    delta.cellM !== undefined &&
    delta.cellM !== 1 &&
    delta.cellM !== 5 &&
    delta.cellM !== 10
  ) {
    throw new RangeError('delta cellM must be 1, 5 or 10');
  }
  const dirtyChunks = sortedChunkIds(
    delta.dirtyChunks,
    delta.cells,
    delta.chunkCells,
  );
  for (let index = 0; index < dirtyChunks.length; index += 1) {
    if (dirtyChunks[index] !== delta.dirtyChunks[index]) {
      throw new RangeError('delta chunk ids must be sorted ascending');
    }
  }
  const out = new Float32Array(base);
  let bytes: Uint8Array;
  if (typeof Buffer !== 'undefined') {
    bytes = new Uint8Array(Buffer.from(delta.payloadB64, 'base64'));
  } else {
    const decodedBinary = atob(delta.payloadB64);
    bytes = new Uint8Array(decodedBinary.length);
    for (let byteIndex = 0; byteIndex < decodedBinary.length; byteIndex += 1)
      bytes[byteIndex] = decodedBinary.charCodeAt(byteIndex);
  }
  if (
    bytes.byteLength !==
    packedCells(delta.cells, delta.chunkCells, dirtyChunks) * 4
  ) {
    throw new RangeError('delta payload length does not match its chunks');
  }
  if (hashBytes(bytes) !== delta.checksum)
    throw new RangeError('delta checksum mismatch');
  if (delta.checksumV2 === undefined) {
    throw new RangeError('delta checksumV2 is required');
  }
  if (
    hashDeltaV2(
      delta.cells,
      delta.chunkCells,
      dirtyChunks,
      bytes,
      delta.cellM,
    ) !== delta.checksumV2
  ) {
    throw new RangeError('delta checksumV2 mismatch');
  }
  const floats = new Float32Array(
    bytes.buffer,
    bytes.byteOffset,
    Math.floor(bytes.byteLength / 4),
  );
  let writeOffset = 0;
  for (const chunkId of dirtyChunks) {
    const start = chunkId * delta.chunkCells;
    const end = Math.min(start + delta.chunkCells, out.length);
    for (let cellIndex = start; cellIndex < end; cellIndex += 1)
      out[cellIndex] = floats[writeOffset++] ?? 0;
  }
  return out;
}

/** Hash bytes. */
function hashBytes(bytes: Uint8Array): string {
  let fnvHash = 0x811c9dc5;
  for (let byteIndex = 0; byteIndex < bytes.length; byteIndex += 1) {
    fnvHash ^= bytes[byteIndex] ?? 0;
    fnvHash = Math.imul(fnvHash, 0x01000193) >>> 0;
  }
  return fnvHash.toString(16).padStart(8, '0');
}

/** Checksum covering the delta geometry (cells, chunk size, chunk ids) + payload. */
function hashDeltaV2(
  cells: number,
  chunkCells: number,
  dirtyChunks: readonly number[],
  bytes: Uint8Array,
  cellM?: 1 | 5 | 10,
): string {
  const metadata = `${cells}|${chunkCells}|${dirtyChunks.join(',')}|${cellM === undefined ? '' : `${cellM}m|`}`;
  let fnvHash = 0x811c9dc5;
  for (let index = 0; index < metadata.length; index += 1) {
    fnvHash ^= metadata.charCodeAt(index);
    fnvHash = Math.imul(fnvHash, 0x01000193) >>> 0;
  }
  for (let byteIndex = 0; byteIndex < bytes.length; byteIndex += 1) {
    fnvHash ^= bytes[byteIndex] ?? 0;
    fnvHash = Math.imul(fnvHash, 0x01000193) >>> 0;
  }
  return fnvHash.toString(16).padStart(8, '0');
}
