# Stage 2 — Sharded versus inline

Intent: do `workers:0` fallback and `workers:1` sorted-merge produce identical state?

## Source trace (source-verified)

`src/farmbench/engine/spatial/parallel/pool.ts`:
- `#nightCloseSync:41-52` — reference kernel, `workers:0`, `fallback:true`.
- `#nightCloseShardedInline:60-94` — plans grid/herd shards with one worker, accumulates `(fieldId,chunkId)`/`(herdId,range)` partials.
- `#recombineNightClose:97-115` — shared sorted merge via `mergeScalarPartials`, then grid mean + herd mean/1000.
- Threaded fan-out is deliberately kept in `scripts/bench/parallel-workers.ts:41,222` so `engine/` has no node/bun imports; that file comments that pool on/off hashes are identical (`:161-168`).

## Probe actually run (runtime-probed)

Inline `bun -e` with `rasters=[Float32Array(1024)]`, `herd=Float64Array(128)`, `layers=1`, `cellsPerField=1024`:
```
sync    = {value:0.8499602575533354, workers:0, fallback:true}
sharded = {value:0.8499602575533354, workers:1, fallback:false}
delta   = 0
```
This is the same synthetic shape used by `runPerformanceProfile#syntheticNightCloseInput:309-328`.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Bit-identical under the synthetic workload | runtime-probed | delta 0 above. |
| Runtime asserts parity | source-verified | `performance.ts#runPerformanceProfile:368-372` throws if `|sync-sharded| > 1e-9`. |
| Runtime assertion has a caller | source-verified (negative) | `runPerformanceProfile` has no caller anywhere. |

## Verdict
The optimized path is genuinely equivalent on the probed input, but the parity assertion lives only inside an uncalled profiler, so no release path proves it.

## Fix
Extract `assertNightCloseParity()` into a directly callable helper and invoke it from `scripts/validity-gates.ts#runSelfCheck` so the release step records the parity result.
