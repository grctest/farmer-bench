# Stage 2 - Sharded versus inline

## Do `workers: 0` and `workers: 1` produce bit-identical state?

**The helpers produce bit-identical *values* at every shard count
(source-verified).**

- `nightCloseSync` (pool.ts:39-50) is the single-thread reference
  (`--workers=0` fallback, `workers: 0, fallback: true`).
- `nightCloseShardedInline` (pool.ts:58-96) plans grid and herd shards, sums
  each shard, and recombines through the shared sorted merge
  `recombineNightClose` (99-117).
- `recombineNightClose` splits partials by herd-id prefix, merges grid partials
  and herd partials separately in key order (`mergeScalarPartials`,
  shards.ts), then divides identically to the reference.
- The profile checks `Object.is(syncClose.value, shardedClose.value)` at each
  count in `NIGHT_CLOSE_PARITY_SHARD_COUNTS` = [1, 2, 4, 8]
  (performance.ts:550-580), publishing `syncDigest`/`shardedDigest` via
  `hashF32` and `bitIdentical` per count plus an aggregate parity row.
- `comparePerformanceProfile` fails on any parity entry whose `pass` is not
  true (performance.ts:744-752), and that comparison is part of the release
  collection's `publishable` (validity-gates.ts:684-685).

## Notes

- This is value-level parity (`Object.is` on the scalar), not a full-state hash;
  the night close returns one scalar. The docs call it "bit-identical state"
  in spirit.
- `verifyNightCloseParity` (pool.ts:126-137) compares `checksumScalar` of both
  and is documented as having no live caller (`lat.md/spatial-internals.md`).
- Threaded fan-out lives in `scripts/bench/parallel-workers.ts`, outside
  `engine/`.
