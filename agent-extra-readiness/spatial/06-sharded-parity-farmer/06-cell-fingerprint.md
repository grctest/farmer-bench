# Stage 6 — Cell fingerprint

## Question

Do `hashF32` digests agree across the two paths, and is that digest actually part of the close result?

## Probe performed

The probe hashed the synthetic raster and the scalar outputs:

| Digest | Value |
|---|---|
| `hashF32(rasters[0])` | `6eefd245` |
| `hashF32(Float32Array.from([sync.value]))` | `c0b0ac4e` |
| `hashF32(Float32Array.from([sharded.value]))` | `c0b0ac4e` |

`hashF32.scalarsMatch: true` — the digests agree, consistent with the bit-identical scalar values (`0.8499602575533354` both). Note these digests were computed **by the probe**: neither `nightCloseSync` nor `nightCloseShardedInline` returns a digest. `referenceNightClose` returns a `number` (`kernels.ts:60-76`), and `hashF32` (`kernels.ts:83-92`) is a separate FNV-1a helper over float bits via a shared `DataView`.

## What works

- `hashF32` is deterministic (shared `F32_SCRATCH` is safe because hashing is synchronous) and produces the same digest for equal bit patterns.
- `grid.ts#hashCells:17` provides a chunk-ordered cell digest used by `benchNightClose` (`io.ts:209`) and grid snapshots — a real cell-fingerprint primitive exists in the codebase.

## What is broken or missing for an AI agent

- The named harness never computes or compares a digest: `performance.ts:368-372` compares raw values with a `1e-9` tolerance and throws. There is no `hashF32` call in `src/farmbench/validity/` at all.
- `lat.md/spatial-internals.md#Shards and reference close:23` states `hashF32` "hashes results for parity checks"; its only live caller is `scripts/bench/parallel-bench.ts:179,242`, where it hashes `checksumScalar(value)` — a 6dp-rounded scalar — not the close's native output. So sub-`1e-6` drift between worker counts would be invisible to the bench fingerprint.
- `benchNightClose`, the only helper returning a cell digest (`hash` via `hashCells`), has no caller (`scripts/unused-exports-baseline.json:163`).

## Fix

1. Make the close result carry `{value, digest}` where `digest = hashF32(Float32Array.from([value]))`, and have `checksumScalar` remain display-only.
2. In `runPerformanceProfile`, compare `sync.digest` and `sharded.digest` with strict equality and publish both in the `grid_night_close` sample (see stage 8).
3. In `parallel-bench.ts:242`, hash the raw value bits instead of `checksumScalar(value)` so multi-worker bit-identity is actually verified.

## Evidence citations

Probe fields `hashF32.raster0`, `hashF32.syncScalar`, `hashF32.shardedScalar`, `hashF32.scalarsMatch`; `src/farmbench/engine/spatial/parallel/kernels.ts#hashF32:83-92`, `#checksumScalar:95-97`; `scripts/bench/parallel-bench.ts:242-255`; `src/farmbench/engine/spatial/io.ts#benchNightClose:179-219`; `lat.md/spatial-internals.md#Shards and reference close:19-23`.
