/**
 * Snapshot delta + compression for grids (parallel execution — realism/).
 *
 * Stores only dirty chunks per tick; clean/fallow chunks are skipped by
 * reference. Encoding is deterministic: chunks sorted ascending, raw
 * little-endian Float32 bytes, base64 payload, FNV-1a checksum. No
 * timestamps, no wall-clock.
 */

export interface GridDelta {
  readonly kind: 'grid-delta-v1';
  readonly cells: number;
  readonly chunkCells: number;
  readonly dirtyChunks: readonly number[];
  readonly payloadB64: string;
  readonly checksum: string;
}

// @lat: [[spatial-internals#Spatial internals#Delta encoding]]
/** Returns sorted dirty-chunk ids where any cell differs. */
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

/** Encodes dirty-chunk slices (sorted) to a deterministic delta record. */
export function encodeDelta(
  curr: Float32Array,
  dirtyChunks: readonly number[],
  chunkCells: number,
): GridDelta {
  const sorted = [...dirtyChunks].sort(
    (lowerChunk, higherChunk) => lowerChunk - higherChunk,
  );
  const total = sorted.reduce(
    (runningTotal, chunkId) =>
      runningTotal + Math.min(chunkCells, curr.length - chunkId * chunkCells),
    0,
  );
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
  };
}

/** Restores `base` with a delta (base is not mutated). */
export function decodeDelta(
  base: Float32Array,
  delta: GridDelta,
): Float32Array {
  if (delta.cells !== base.length) throw new RangeError('delta cells mismatch');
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
  if (hashBytes(bytes) !== delta.checksum)
    throw new RangeError('delta checksum mismatch');
  const floats = new Float32Array(
    bytes.buffer,
    bytes.byteOffset,
    Math.floor(bytes.byteLength / 4),
  );
  let writeOffset = 0;
  for (const chunkId of delta.dirtyChunks) {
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
