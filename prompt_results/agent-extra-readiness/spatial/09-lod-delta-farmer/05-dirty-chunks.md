# Stage 5 — Dirty chunks

Live dirty detection uses `src/farmbench/engine/spatial/grid.ts#DirtyChunks`, not the parallel codec helper. `[SOURCE]`

## Live path

`grid-tick.ts:915-919` marks all chunks on work orders, rain, or hail; `closeNightChunks:691` reads `entry.dirty.dirtyList()`, walks `cellsOfChunk` (`:749`), closes each cell, and clears each chunk (`:777`). Snapshots copy dirty bits at `:1075`; `encodeRecordFieldDelta:1227-1229` restores them from the record to derive `gridChunks`. `[SOURCE]`

## Bench helper (F2)

`src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks:21-45` flags a chunk on exact Float32 inequality with fixed-size slices. Callers are `scripts/bench/parallel-bench.ts:198,201` and `tests/unit/parallel-determinism.test.ts:91`. `[RUNTIME]` On a changed ramp it returned sorted `[0,6]`, but fixed slices cannot express the short edge chunks at 5/10 m that `encodeChunkSlices:1160-1183` handles via `chunkLens`.

## Verdict

PASS on live dirty discipline; F2 is a documentation/wiring nit. Do not replace `DirtyChunks.dirtyList()` with fixed-size slicing.
