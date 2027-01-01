/**
 * Deterministic Night-close sharding: single-threaded reference plus the inline
 * sharded path. Threaded fan-out lives in `scripts/bench/parallel-workers.ts`
 * so `engine/` stays free of `node:`/`bun:` imports. Shards are key-addressed
 * with a fixed per-run count and merged in key order; no RNG, no wall-clock.
 */
import {
  checksumScalar,
  gridShardSum,
  herdShardSum,
  referenceNightClose,
} from './kernels.ts';
import {
  mergeScalarPartials,
  planGridShards,
  planHerdShards,
} from './shards.ts';

/** Structured night close input exchanged between pool callers. */
export interface NightCloseInput {
  readonly rasters: readonly Float32Array[];
  readonly layers: number;
  readonly herd: Float64Array;
  readonly cellsPerField: number;
  readonly fieldIds?: readonly string[];
  readonly herdId?: string;
  readonly shardCount?: number;
}

/** Structured night close result exchanged between pool callers. */
export interface NightCloseResult {
  readonly value: number;
  readonly workers: number;
  readonly fallback: boolean;
}

// @lat: [[spatial-realism#Spatial realism#Parallel determinism and caching]]
/** Single-threaded reference — the `--workers=0` bit-identical fallback. */
export function nightCloseSync(input: NightCloseInput): NightCloseResult {
  return {
    value: referenceNightClose(
      input.rasters,
      input.layers,
      input.herd,
      input.cellsPerField,
    ),
    workers: 0,
    fallback: true,
  };
}

/** Field id at. */
function fieldIdAt(input: NightCloseInput, i: number): string {
  return input.fieldIds?.[i] ?? `field-${i}`;
}

/**
 * Default shard count for an inline sharded close when the caller omits one.
 * A single-shard close is tautologically identical to the reference, so the
 * default exercises a genuine multi-shard merge.
 */
export const DEFAULT_NIGHT_CLOSE_SHARD_COUNT = 4;

/** Inline sharded path with a caller-selected shard count and no threads. */
export function nightCloseShardedInline(
  input: NightCloseInput,
): NightCloseResult {
  const shardCount = input.shardCount ?? DEFAULT_NIGHT_CLOSE_SHARD_COUNT;
  if (!Number.isSafeInteger(shardCount) || shardCount < 1) {
    throw new RangeError('shardCount must be a positive safe integer');
  }
  const partials: { readonly key: string; readonly value: number }[] = [];
  const herdId = input.herdId ?? 'herd-0';
  input.rasters.forEach((raster, fi) => {
    const fieldId = fieldIdAt(input, fi);
    for (const shard of planGridShards(fieldId, raster.length, shardCount)) {
      partials.push({
        key: shard.key,
        value: gridShardSum({
          raster,
          layers: input.layers,
          start: shard.startCell,
          end: shard.endCell,
        }),
      });
    }
  });
  for (const shard of planHerdShards(herdId, input.herd.length, shardCount)) {
    partials.push({
      key: shard.key,
      value: herdShardSum({
        weights: input.herd,
        start: shard.start,
        end: shard.end,
      }),
    });
  }
  return {
    value: recombineNightClose(input, partials),
    workers: shardCount,
    fallback: false,
  };
}

/**
 * Merges grid partials in reference order: rasters as the input lists them,
 * then ascending shard key within a raster. Addition is commutative for
 * reals but not for floats, so this pins the exact accumulation order of
 * `referenceNightClose`.
 */
function mergeGridPartials(
  input: NightCloseInput,
  partials: readonly { readonly key: string; readonly value: number }[],
): number {
  const fieldOrder = new Map<string, number>();
  (input.fieldIds ?? []).forEach((fieldId, index) => {
    if (!fieldOrder.has(fieldId)) fieldOrder.set(fieldId, index);
  });
  const orderOf = (fieldId: string): number => {
    const known = fieldOrder.get(fieldId);
    if (known !== undefined) return known;
    const fallback = /^field-(\d+)$/.exec(fieldId);
    return fallback === null ? Number.MAX_SAFE_INTEGER : Number(fallback[1]);
  };
  const ordered = partials.map((partial) => {
    const split = partial.key.lastIndexOf(':');
    const owner = split < 0 ? partial.key : partial.key.slice(0, split);
    const shard = split < 0 ? 0 : Number(partial.key.slice(split + 1));
    return {
      field: orderOf(owner),
      shard: Number.isFinite(shard) ? shard : 0,
      value: partial.value,
    };
  });
  ordered.sort(
    (left, right) => left.field - right.field || left.shard - right.shard,
  );
  let acc = 0;
  for (const partial of ordered) acc += partial.value;
  return acc;
}

/** Sorted-merge recombination shared by the inline and threaded runners. */
export function recombineNightClose(
  input: NightCloseInput,
  partials: readonly { readonly key: string; readonly value: number }[],
): number {
  const fields = input.rasters.length === 0 ? 1 : input.rasters.length;
  const herdId = input.herdId ?? 'herd-0';
  const gridPartials = partials.filter(
    (partial) => !partial.key.startsWith(`${herdId}:`),
  );
  const herdPartials = partials.filter((partial) =>
    partial.key.startsWith(`${herdId}:`),
  );
  const gridSum = mergeGridPartials(input, gridPartials);
  const herdSum = mergeScalarPartials(herdPartials);
  return (
    gridSum / (input.cellsPerField * fields) +
    herdSum / Math.max(1, input.herd.length) / 1000
  );
}

export interface NightCloseParity {
  readonly syncChecksum: number;
  readonly shardedChecksum: number;
  readonly identical: boolean;
  readonly bitIdentical: boolean;
  readonly workers: number;
}

/**
 * Runs the single-threaded reference and the inline sharded close over the same
 * input and compares their canonical 6dp checksums. Callers derive the release
 * verdict from `identical`; the exact-bit `bitIdentical` flag is diagnostic
 * because float addition is not associative across shard boundaries.
 */
export function verifyNightCloseParity(
  input: NightCloseInput,
): NightCloseParity {
  const sync = nightCloseSync(input);
  const sharded = nightCloseShardedInline(input);
  const syncChecksum = checksumScalar(sync.value);
  const shardedChecksum = checksumScalar(sharded.value);
  return {
    syncChecksum,
    shardedChecksum,
    identical: syncChecksum === shardedChecksum,
    bitIdentical: Object.is(sync.value, sharded.value),
    workers: input.shardCount ?? DEFAULT_NIGHT_CLOSE_SHARD_COUNT,
  };
}
