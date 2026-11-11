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
  for (let c = 0; c < chunks; c += 1) {
    const start = c * chunkCells;
    const end = Math.min(start + chunkCells, curr.length);
    let changed = false;
    for (let i = start; i < end; i += 1) {
      if ((prev[i] ?? 0) !== (curr[i] ?? 0)) {
        changed = true;
        break;
      }
    }
    if (changed) dirty.push(c);
  }
  return dirty;
}

/** Encodes dirty-chunk slices (sorted) to a deterministic delta record. */
export function encodeDelta(
  curr: Float32Array,
  dirtyChunks: readonly number[],
  chunkCells: number,
): GridDelta {
  const sorted = [...dirtyChunks].sort((a, b) => a - b);
  const total = sorted.reduce(
    (n, c) => n + Math.min(chunkCells, curr.length - c * chunkCells),
    0,
  );
  const packed = new Float32Array(total);
  let o = 0;
  for (const c of sorted) {
    const start = c * chunkCells;
    const end = Math.min(start + chunkCells, curr.length);
    for (let i = start; i < end; i += 1) packed[o++] = curr[i] ?? 0;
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
    let s = '';
    for (let i = 0; i < bytes.length; i += 1)
      s += String.fromCharCode(bytes[i] ?? 0);
    b64 = btoa(s);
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
    const s = atob(delta.payloadB64);
    bytes = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i += 1) bytes[i] = s.charCodeAt(i);
  }
  if (hashBytes(bytes) !== delta.checksum)
    throw new RangeError('delta checksum mismatch');
  const floats = new Float32Array(
    bytes.buffer,
    bytes.byteOffset,
    Math.floor(bytes.byteLength / 4),
  );
  let o = 0;
  for (const c of delta.dirtyChunks) {
    const start = c * delta.chunkCells;
    const end = Math.min(start + delta.chunkCells, out.length);
    for (let i = start; i < end; i += 1) out[i] = floats[o++] ?? 0;
  }
  return out;
}

/** Hash bytes. */
function hashBytes(bytes: Uint8Array): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i += 1) {
    h ^= bytes[i] ?? 0;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
