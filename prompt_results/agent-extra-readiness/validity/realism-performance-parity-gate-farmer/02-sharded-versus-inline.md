# Stage 2 - Sharded versus inline

**Question:** do the `workers: 0` fallback and the `workers: 1` sorted-merge path produce
bit-identical state?

**Short answer:** the `workers: 0` fallback is the sequential reference and the `workers: 1`
path is a **single-shard** run, so that pair agrees trivially and exercises no cross-shard
merge. Multi-shard equivalence is exercised only by the profile at 1/2/4/8 shards, where exact
bit identity is not guaranteed by construction because float addition is regrouped. The live
tick itself acknowledges this and compares a 6-decimal checksum instead.

Probe substitute (operator constraint): caller chains and source analysis below; no benchmark
was run.

## Contract read from the docs

- `lat.md/spatial-realism.md:31-37` - "Sharded Night close must be bit-identical to the
  single-threaded reference." `nightCloseSync` is the `--workers=0` fallback,
  `nightCloseShardedInline` uses workers=1 semantics with no threads, and
  `recombineNightClose` is the shared sorted-merge recombination.
- `lat.md/spatial-internals.md:3-5` - "The design goal is bit-identical results whether work
  runs in one thread or many."
- `lat.md/spatial-internals.md:25-33` - shard planners, `referenceNightClose` as truth,
  `sortByKey` as the single merge choke point, and the claim that "any shard count visits the
  same cells in the same accumulation order as the reference".
- `lat.md/runner-internals.md:63-69` - the named "Concurrency and commit helpers" section is
  about `ProviderSemaphore` and `commitSessionPhase`, not the Night close. The Night-close
  concurrency contract lives in the spatial documents above; this audit reads both.

## What works

- `src/farmbench/engine/spatial/parallel/shards.ts#planGridShards` (`:41-69`) and
  `#planHerdShards` (`:72-99`) are deterministic, use zero-padded keys, and spread the
  remainder so shard sizes differ by at most one.
- `#shardCount` (`:25-34`) clamps to `min(workers, total)` with a floor of one, and rejects
  non-integers.
- `#sortByKey` (`:102-112`) is a single ordering choke point; `#mergeScalarPartials`
  (`:118-124`) uses it for the herd.
- `src/farmbench/engine/spatial/parallel/kernels.ts#gridShardSum` (`:27-45`) snaps a shard's
  start up to the layer stride (`:35`), and `#referenceNightClose` (`:62-78`) uses the same
  kernel, so the *set* of terms is the same for any shard count.
- `pool.ts#recombineNightClose` (`:137-155`) is shared by the inline and threaded runners.
- `runPerformanceProfile` checks `Object.is` at shard counts 1, 2, 4 and 8
  (`NIGHT_CLOSE_PARITY_SHARD_COUNTS`, `performance.ts:217`), and records a float64-byte digest
  per count via `hashF32`.
- The opt-in live notice (`grid-tick.ts#shardParityNoticeForEntry`, `:1517-1560`) reports
  `bitIdentical`, `checksumIdentical`, both values and worker fields as notice metadata.

## What is broken or missing

| Id | Finding | Severity |
|---|---|---|
| H-4 | Bit identity is not guaranteed; live path says exact bits are informative only | High |
| M-4 | `workers` is the requested shard count; `workers: 1` runs one shard | Medium |
| M-5 | Threaded pool slices rasters before sharding, losing alignment and boundary terms | Medium |
| M-6 | Bench determinism compares a float32 hash of a 6-dp checksum | Medium |
| L-3 | Aggregate parity entry invents `shardCount: 0` and reuses first-entry digests | Low |

### H-4 - the bit-identity contract is not met by construction

`nightCloseShardedInline` sums each shard independently and then adds the partial sums
(`pool.ts:65-95`). The reference accumulates all terms in one running sum
(`kernels.ts:62-78`). Floating-point addition is not associative, so

```
(s0 + s1) + s2   !=   ((a0 + a1) + ...) + ...
```

in general. The code says this itself in `grid-tick.ts:1535-1537`: "Partial sums merge with a
different float association than the sequential reference, so exact bits are informative only;
the canonical 6dp checksum is the comparison that decides parity." The docs and
`runPerformanceProfile`'s `Object.is` check say the opposite.

Two consequences:

1. The profile can fail spuriously on a workload whose grouped sums round differently.
2. The parity cannot detect a wrong sharded implementation that shares the kernel: a stub that
   returns `referenceNightClose(input)` for every shard count passes all four counts, because
   only the final scalar is compared. Nothing checks the partial keys, counts or that shards
   ran.

`hashF32([value])` is a 32-bit FNV digest of the scalar, so it adds no independent evidence.

### M-4 - worker-count semantics

`#nightCloseShardedInline` reads `input.shardCount ?? 1` (`:61`) and reports
`workers: shardCount` (`:93`), but the actual number of shards is
`shardCount(workers, cells)` from `shards.ts` (`:25-34`). For a small raster, 8 requested
workers may be 3 shards. `scripts/bench/parallel-workers.ts#nightCloseParallel` calls the inline
path for `workers === 1` **without** a `shardCount` (`:42`), so the advertised workers=1
sorted-merge path is one grid shard plus one herd shard - there is no cross-shard merge to test.

### M-5 - threaded slicing changes the arithmetic

The threaded paths send `raster.slice(startCell, endCell)` with `start: 0`
(`parallel-workers.ts:50-58`, `:249-259`). `gridShardSum` can only snap to a layer boundary
when it sees the true start; on a slice it starts at 0. If a shard boundary is not layer
aligned (e.g. a 486,000-element raster split 7 ways gives 69,428-element shards, not divisible
by 3), the worker visits a different primary-cell set, and its last cell can read past the
slice as zero. The module comment (`:155-165`) nevertheless claims pool on/off hashes are
identical.

### M-6 - checksum comparison is not bit comparison

`scripts/bench/parallel-bench.ts:248-261` hashes `Float32Array.from([checksumScalar(value)])`.
`checksumScalar` rounds to six decimals (`kernels.ts:98-100`), and the float32 cast loses more
precision. Any difference below 5e-7 is invisible, which is not "bit-identical".

### L-3 - aggregate parity metadata

`runPerformanceProfile:572-580` builds an aggregate entry by spreading the first per-count
entry, overriding `shardCount: 0` and the aggregate `bitIdentical`. Its `syncDigest` and
`shardedDigest` still describe shard count 1. The per-count entries are correct, but the
aggregate row is misleading to a consumer that reads it.

## How to fix

1. Choose the contract: either (a) checksum equality at 6 decimals, matching the live notice
   comment, and rename `bitIdentical`; or (b) exact replay of the reference accumulation
   order, which requires ordered partial terms rather than pre-summed scalars. Update
   `spatial-realism.md` and `spatial-internals.md` to match whichever is chosen.
2. Expose the partial list (key + value) from `nightCloseShardedInline` and assert it in the
   parity check: exact shard-key set, effective shard count, and per-shard values. Then a stub
   that never sharded fails.
3. Pass `shardCount` explicitly from every caller; return both requested and effective worker
   counts.
4. Send absolute ranges (full raster) to worker threads, or snap slices to layer boundaries
   and include boundary cells.
5. Compare exact float64 bits in the bench, not a rounded checksum hash.
6. Drop the aggregate `shardCount: 0` row or give it real digests.
