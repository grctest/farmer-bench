# Stage 2 — Dirty chunks

**Verdict: PASS in the grid path; the doc-named `computeDirtyChunks` is bench-only.**

**Doc intent.** `lat.md/spatial-internals.md#Delta encoding`: `computeDirtyChunks` finds changes and flags a whole chunk on exact Float32 inequality; `lat.md/spatial-internals.md#Coverage masks`: rasterization marks chunks dirty through `chunkOfCell`.

**Source-verified.** The live path uses the 2-D bitset `DirtyChunks` (`src/farmbench/engine/spatial/grid.ts:211-279`), not the linear `computeDirtyChunks`. `applyGridTickToState` marks all chunks on work progress, precipitation or hail (`grid-tick.ts:911-919`) and `closeNightChunks` clears chunks after a cropped Night close (`:777`) or all chunks for fallow (`:893`). `rasterizePasses` (`coverage.ts`) marks worked chunks. `encodeRecordFieldDelta` restores the dirty bits from `record.dirtyBits` (`grid-tick.ts:1227-1229`) and iterates `dirty.dirtyList()` (`:1229`). `computeDirtyChunks` (`parallel/snapshot-delta.ts:21-45`) has no live `src/` caller — only `scripts/bench/parallel-bench.ts:198-201` and a unit test.

**Runtime-probed.** `encodeRecordFieldDelta.dirtyChunks [0]` for a snapshot whose bitset had only chunk 0 marked; `gridSnapshotStatus` reported `[0]` for every layer. No 365-day work-order probe (bun absent).

**Agent impact.** Chunk tracking is correct; the agent sees it via `dirtyChunkIds`. The doc naming a different helper is a documentation/API drift issue, not a functional failure.

**Fix.** Clarify in `lat.md/spatial-internals.md#Delta encoding` that the linear helper is a bench oracle and the field codec uses the grid bitset.
