/**
 * Pure SoA tick kernels (parallel execution — realism/).
 *
 * These are the parallelizable hot kernels spatial simulation (grid) and livestock
 * (herd) own semantically; H provides the worker-ready pure form:
 *
 * - SoA + typed arrays everywhere; no per-cell/per-head objects.
 * - No allocation in the tick loop: callers pass scratch/out buffers.
 * - No RNG inside except addressed draws via explicit `(seed, stream,
 * day, phase, index)` args — never `Math.random`, never iteration order.
 * - Float reduction order is the caller's responsibility (sorted merge).
 *
 * Mirrors the PRE `tick-bench` synthetic Night-close so bench numbers are
 * comparable: weighted 3-layer cell sum + herd mean.
 */

export interface GridKernelArgs {
  readonly raster: Float32Array;
  readonly layers: number;
  readonly start: number;
  readonly end: number;
}

/** Structured herd kernel args exchanged between kernels callers. */
export interface HerdKernelArgs {
  readonly weights: Float64Array;
  readonly start: number;
  readonly end: number;
}

/** Weighted cell sum over `[start, end)` with stride `layers`. */
export function gridShardSum(args: GridKernelArgs): number {
  const { raster, layers, start, end } = args;
  let acc = 0;
  // Stride by layer to mimic multi-layer Night close (B: q_day close).
  for (let cellIndex = start; cellIndex < end; cellIndex += layers) {
    acc +=
      (raster[cellIndex] ?? 0) * 0.5 +
      (raster[cellIndex + 1] ?? 0) * 0.3 +
      (raster[cellIndex + 2] ?? 0) * 0.2;
  }
  return acc;
}

/** Herd weight sum over `[start, end)`. */
export function herdShardSum(args: HerdKernelArgs): number {
  const { weights, start, end } = args;
  let acc = 0;
  for (let weightIndex = start; weightIndex < end; weightIndex += 1)
    acc += weights[weightIndex] ?? 0;
  return acc;
}

// @lat: [[spatial-internals#Spatial internals#Shards and reference close]]
/**
 * Full single-threaded Night-close reference. `pool.ts` `--workers=0`
 * fallback calls exactly this (then divides identically), so the fallback
 * is bit-identical to the sharded path's sorted merge.
 */
export function referenceNightClose(
  rasters: readonly Float32Array[],
  layers: number,
  herd: Float64Array,
  cellsPerField: number,
): number {
  let acc = 0;
  for (const raster of rasters)
    acc += gridShardSum({ raster, layers, start: 0, end: raster.length });
  let herdSum = 0;
  for (let headIndex = 0; headIndex < herd.length; headIndex += 1)
    herdSum += herd[headIndex] ?? 0;
  const fields = rasters.length === 0 ? 1 : rasters.length;
  return (
    acc / (cellsPerField * fields) + herdSum / Math.max(1, herd.length) / 1000
  );
}

const F64_SCRATCH = new ArrayBuffer(8);
const F64_VIEW = new DataView(F64_SCRATCH);

/** FNV-1a 32-bit hash over exact float64 bytes — deterministic value fingerprint. */
export function hashF32(values: Float32Array | readonly number[]): string {
  let fnvHash = 0x811c9dc5;
  for (let valueIndex = 0; valueIndex < values.length; valueIndex += 1) {
    const cellValue = values[valueIndex] ?? 0;
    F64_VIEW.setFloat64(0, cellValue, true);
    for (let byteIndex = 0; byteIndex < 8; byteIndex += 1) {
      fnvHash ^= F64_VIEW.getUint8(byteIndex);
      fnvHash = Math.imul(fnvHash, 0x01000193) >>> 0;
    }
  }
  return fnvHash.toString(16).padStart(8, '0');
}

/** Deterministic checksum of one Night-close scalar (6dp canonical). */
export function checksumScalar(value: number): number {
  return Number(value.toFixed(6));
}
