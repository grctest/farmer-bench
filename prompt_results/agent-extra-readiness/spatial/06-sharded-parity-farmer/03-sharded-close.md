# Stage 3 — Sharded close

## What works (source-verified)

- `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseShardedInline` (lines 58–96) is the
  sharded path. Its caller chain for the published verdict:
  `scripts/validity-gates.ts:284` → `performance.ts#runPerformanceProfile:552-555` (one call per
  shard count in `NIGHT_CLOSE_PARITY_SHARD_COUNTS`) and `:585` (timed sample). Other live callers:
  `scripts/bench/parallel-workers.ts:42,223` (workers 1), `grid-tick.ts#shardParityNoticeForEntry:1531`
  (fixed 4 shards), `tests/unit/parallel-determinism.test.ts`, `tests/unit/parallel-pool-persistent.test.ts`,
  `tests/unit/engine/grid-audit-fixes.test.ts`.
- It builds grid partials via `src/farmbench/engine/spatial/parallel/shards.ts#planGridShards` and
  herd partials via `#planHerdShards`, then merges with
  `pool.ts#recombineNightClose` (lines 137–155). Grid and herd partials are separated by a
  `herdId:` key prefix, merged independently, then divided identically to the reference.
- **Resolved since prior audit (layer alignment):** `kernels.ts#gridShardSum` (line 35) now snaps
  each shard's start up to the layer stride (`Math.ceil(start / layers) * layers`). Combined with
  the contiguous shard ranges from `planGridShards` (keys `fieldId:000000`, `shards.ts:60`), every
  cell base `k*layers` in `[0, raster.length)` is visited exactly once regardless of shard count —
  no skipped or double-counted cells for non-layer-aligned shard boundaries. This addresses the
  "multi-layer parity only correct when shard boundaries are layer-aligned" lead.
- **Resolved since prior audit (multi-field order):** `pool.ts#mergeGridPartials` (lines 104–134)
  now orders grid partials by `fieldIds` index then ascending shard number, pinning the same
  raster order as `referenceNightClose`. Previously `recombineNightClose` used only
  `shards.ts#mergeScalarPartials`, which sorts by key lexicographically without `fieldIds` context.
- Threaded fan-out is deliberately out of `engine/`: `scripts/bench/parallel-workers.ts` maps
  workers 0 → `nightCloseSync`, 1 → `nightCloseShardedInline`, N → real threads; `engine/` keeps no
  `node:`/`bun:` imports (`lat.md/spatial-internals#Shards and reference close`).

## What is broken or missing for an agent

- Bit-identity of the merge is guaranteed only up to float associativity. `referenceNightClose`
  accumulates each cell into a running total, while the sharded path sums per-shard partials and
  then adds those partials; for arbitrary Float32 rasters `((a+b)+c)+d` need not equal
  `(a+b)+(c+d)` bitwise. The current harness passes on one fixed input, but the code does not
  enforce a per-cell accumulation order that would make the guarantee input-independent. This is
  recorded as finding L2 (published case is single-field / `layers: 1`).
- The sharded path is never reached from a default runner tick (see stage 5).

## How to fix

- Add a published parity case with 2 fields and `layers = 3` (or `LAYER_NAMES.length = 18`) and
  non-representable floats; if it diverges, either accept a documented tolerance for the general
  case or change the reference/shard merge to accumulate per cell in one fixed order.
- Keep the layer-stride snapping and field-order merge; add a comment in `recombineNightClose`
  noting the residual associativity caveat so future readers do not overclaim bit-identity.

## Evidence

source-verified (`pool.ts#nightCloseShardedInline` :58-96 → `#recombineNightClose` :137-155 →
`shards.ts#planGridShards` :41-69 / `#planHerdShards` :72-99; fix diffs in `kernels.ts:35` and
`pool.ts:104-134`). Runtime not re-probed.
