/**
 * Deterministic sharding + sorted merge (Agent H — realism/08).
 *
 * Shards are addressed by stable keys `(fieldId, chunkId)` for grids and
 * `(herdId, start)` for herds. The shard COUNT is fixed per run
 * (`workerCount` clamped to >= 1 internally; callers map `--workers=0` to
 * the single-threaded fallback before calling here). Reductions MUST sort
 * by key before combining so worker count/ordering never changes results
 * (24 §2.3, 02 §3, contracts §2/§5).
 *
 * No RNG, no wall-clock, no allocation in hot paths beyond the returned
 * plan arrays (built once per run, not per tick).
 */

export interface GridShard {
  readonly key: string;
  readonly fieldId: string;
  readonly chunkId: number;
  readonly startCell: number;
  readonly endCell: number;
}

export interface HerdShard {
  readonly key: string;
  readonly herdId: string;
  readonly start: number;
  readonly end: number;
}

/** Clamps worker count to a fixed positive shard count. */
export function shardCount(workers: number, total: number): number {
  if (!Number.isSafeInteger(workers) || workers < 1) {
    throw new RangeError('workers must be a positive safe integer');
  }
  if (!Number.isSafeInteger(total) || total < 0) {
    throw new RangeError('total must be a non-negative safe integer');
  }
  if (total === 0) return 1;
  return Math.min(workers, total);
}

/**
 * Plans contiguous grid shards over `[0, cells)`.
 * Keys sort lexicographically = numeric chunk order (zero-padded).
 */
export function planGridShards(
  fieldId: string,
  cells: number,
  workers: number,
): readonly GridShard[] {
  if (fieldId.length === 0) throw new RangeError('fieldId must not be empty');
  if (!Number.isSafeInteger(cells) || cells < 0) {
    throw new RangeError('cells must be a non-negative safe integer');
  }
  const n = shardCount(workers, cells);
  const shards: GridShard[] = [];
  const base = Math.floor(cells / n);
  let remainder = cells % n;
  let start = 0;
  for (let chunkId = 0; chunkId < n; chunkId += 1) {
    const size = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
    const end = start + size;
    shards.push({
      key: `${fieldId}:${String(chunkId).padStart(6, '0')}`,
      fieldId,
      chunkId,
      startCell: start,
      endCell: end,
    });
    start = end;
  }
  return shards;
}

/** Plans contiguous herd shards over `[0, head)`. */
export function planHerdShards(
  herdId: string,
  head: number,
  workers: number,
): readonly HerdShard[] {
  if (herdId.length === 0) throw new RangeError('herdId must not be empty');
  if (!Number.isSafeInteger(head) || head < 0) {
    throw new RangeError('head must be a non-negative safe integer');
  }
  const n = shardCount(workers, head);
  const shards: HerdShard[] = [];
  const base = Math.floor(head / n);
  let remainder = head % n;
  let start = 0;
  for (let i = 0; i < n; i += 1) {
    const size = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
    const end = start + size;
    shards.push({
      key: `${herdId}:${String(start).padStart(8, '0')}`,
      herdId,
      start,
      end,
    });
    start = end;
  }
  return shards;
}

/** Sorts partials by key; the single choke point for deterministic merge. */
export function sortByKey<T extends { readonly key: string }>(
  partials: readonly T[],
): T[] {
  return [...partials].sort((a, b) =>
    a.key < b.key ? -1 : a.key > b.key ? 1 : 0,
  );
}

/**
 * Merges per-shard scalar partials in sorted-key order (addition is
 * commutative here, but order is still fixed for float reproducibility).
 */
export function mergeScalarPartials(
  partials: readonly { readonly key: string; readonly value: number }[],
): number {
  let acc = 0;
  for (const p of sortByKey(partials)) acc += p.value;
  return acc;
}
