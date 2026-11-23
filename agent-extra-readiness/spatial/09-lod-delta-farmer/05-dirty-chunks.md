# Stage 5 — Dirty chunks

## Question

Driving `computeDirtyChunks`, are changed chunk ids sorted and complete so a delayed replay knows what changed?

## Intended contract (docs)

`lat.md/spatial-internals.md#Delta encoding:31-35` says `computeDirtyChunks` "finds changes" and dirty-chunk deltas "encode only changed cells for snapshots and replay." `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks:20-45` returns sorted dirty-chunk ids where any cell differs. `lat.md/spatial-realism.md#Grid truth:15-17` says rasters advance "on a fixed grid cadence in dirty chunks" and dirty bits are what replay resumes from.

## What works

- The helper is correct and deterministic in isolation: probe `computeDirtyChunks(prev, curr, 10)` on arrays of 100 cells with changes planted in chunks 1, 5, 9 (out of order) returned `dirty: [1,5,9]`, `sorted: true`, `complete: true` — every and only changed chunk is reported, ascending.
- The **live** grid tick does track dirty chunks, just through a different mechanism: `DirtyChunks` bitset (`grid.ts#DirtyChunks`) marked on alloc (`grid-tick.ts:327-328`), on worked/precip/hail M/A/E ticks (`:770-778`), cleared at night close (`:641`) or fallow (`:752`). `updateDirtyChunks` iterates `entry.dirty.dirtyList()` in id order (`:407,427`), so production chunk work is deterministic.
- Snapshots carry those dirty bits with the rasters (`snapshotFieldGrid:914-927`, `restoreFieldGrid:937-976`), which is the state a delayed replay would resume from.

## What is broken or missing for an AI agent

- **`computeDirtyChunks` has no production caller.** Caller matrix: only `scripts/bench/parallel-bench.ts:192,195` and `tests/unit/parallel-determinism.test.ts:16,91` call it; the `src/` hits at `snapshot-delta.ts:21` are its own definition. Production never diffs two rasters to discover changes — it mutates a bitset instead. The helper the docs name as the change-detector for replay is advisory.
- **Loss of the documented diff semantics.** `computeDirtyChunks` compares `prev` vs `curr` by value, so it can detect changes made by any writer (including a restored/delayed raster). The live bitset only marks changes made *through this tick path*; a raster mutated by `restoreFieldGrid` or a delta replay carries whatever dirty bits the record had, so "what changed since the delayed point" is not recomputed from truth.
- **No tool exposes dirty chunks.** `get_grid_status` reports work-order `zoneProgress`-derived `dirtyZones` (`observability.ts:493-506`), not raster chunk ids; the agent cannot ask "which chunks changed since tick N?"

## Fix

1. Either wire `computeDirtyChunks` into the snapshot/delta path — compute the dirty list from `prevSnapshot.layers[layer]` vs the live layer at commit time in `src/farmbench/runner/session-commit.ts#snapshotSessionGrid:21` — or update `lat.md/spatial-internals.md#Delta encoding` to state that the live path uses the `DirtyChunks` bitset and the helper is a codec utility only.
2. Add `get_grid_dirty_chunks` (read-only) to `observabilityToolEntries`, returning `gridEntryFor(...).dirty.dirtyList()` so a delayed-replay agent can see exactly which chunks need replay.
3. Add a regression test that a snapshot taken after a restored raster reports the same dirty ids as `computeDirtyChunks(prev, curr, ...)` would.

## Evidence citations

`src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks:21-45`; `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:385-533` (line 407/427), `#snapshotFieldGrid:914`, `#restoreFieldGrid:937`; `scripts/bench/parallel-bench.ts:192,195`; `tests/unit/parallel-determinism.test.ts:91`; `--seed 1` probe `s09-delta-codec.json` (`computeDirtyChunks`) and `probes/s09-caller-matrix.txt`.
