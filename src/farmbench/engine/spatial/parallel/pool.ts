/**
 * Deterministic Night-close sharding (parallel execution — realism/).
 *
 * Pure engine surface only: single-threaded reference (`nightCloseSync`)
 * and the inline sharded path (`nightCloseShardedInline`, caller-selected
 * shard count with no threads). Threaded fan-out lives in
 * `scripts/bench/parallel-workers.ts` so `engine/` stays free of
 * `node:`/`bun:` imports per the architecture gate (POST hardening;
 * engine behavior unchanged).
 *
 * - Shards addressed by `(fieldId, chunkId)` / `(herdId, range)`; shard
 * count fixed per run; merge sorts by key (see `shards.ts`).
 * - No RNG here except addressed draws passed as args; no wall-clock.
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

/** Inline sharded path with a caller-selected shard count and no threads. */
export function nightCloseShardedInline(
  input: NightCloseInput,
): NightCloseResult {
  const shardCount = input.shardCount ?? 1;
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
  const gridSum = mergeScalarPartials(gridPartials);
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
  readonly workers: number;
}

export function verifyNightCloseParity(
  input: NightCloseInput,
): NightCloseParity {
  const syncChecksum = checksumScalar(nightCloseSync(input).value);
  const shardedChecksum = checksumScalar(nightCloseShardedInline(input).value);
  return {
    syncChecksum,
    shardedChecksum,
    identical: syncChecksum === shardedChecksum,
    workers: input.shardCount ?? 1,
  };
}
