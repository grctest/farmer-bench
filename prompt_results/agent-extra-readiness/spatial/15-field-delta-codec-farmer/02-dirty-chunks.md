# 02 — Dirty chunks

**Stage question:** does a tick mark the correct 2D grid chunks dirty for each layer?

**Outcome: pass, with a caveat.** The tick does mark a correct, bounded 2-D chunk bitset, and every layer delta is built from it — but the bitset is one field-global mask shared by all 18 layers, not a per-layer mask, and Night clears it before the snapshot that is persisted.

## Evidence

### Probe 02 — per-phase dirty chunks on seed 1 (`runtime-probed`)

Command: `bun /tmp/probe-dirty.ts` (advance `end_phase` / `end_day` and print `gridSnapshotStatus` + the newest persisted record after each transition).

```
STEP0(OK) {"clock":{"tick":1,"day":1,"phase":"afternoon"},"snapshotId":2,
  "layersWithDirty":[18 layers, each {"chunks":[0,1,2,3,4],"lens":[4096,4096,4096]}],
  "dirtyLayerCount":18,"totalDeltaCells":2912400,"liveChecksum":"b657016d"}
STEP1(OK) {"clock":{"tick":2,"day":1,"phase":"evening"},"snapshotId":3,
  "dirtyLayerCount":18,"totalDeltaCells":2912400,"liveChecksum":"162aaada"}
STEP2(OK) {"clock":{"tick":4,"day":2,"phase":"morning"},"snapshotId":5,
  "layersWithDirty":[],"dirtyLayerCount":0,"totalDeltaCells":0,"liveChecksum":"c0730ab2"}
```

- At tick 1 the grid is 200 m × 809 m at 1 m = 161,800 cells = 936 chunks; the delta reports `layers=18`, `chunks=936`, `cells=2,912,400` (18 × 161,800), matching the whole grid when every chunk is dirty. `chunkLens` is 4096 = 64×64 per full chunk.
- At tick 4 (Night closed), `dirtyLayerCount: 0` and `totalDeltaCells: 0`: `applyGridTickToState` calls `entry.dirty.clearAll()` in the fallow branch and the Night close clears the bitset for working fields, so the persisted snapshot attached to the Night commit carries **an empty delta for every layer**.

### Source trace (`source-verified`)

- `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` unions dirty sources into a single `entry.dirty` (`markAll()` on precipitation/hail, `mark(chunkId)` for each worked order's `coverage.dirtyChunks`, plus `markDirty: true` from zone commit deltas). One `DirtyChunks` bitset lives on `GridFieldEntry`, not per layer.
- `src/farmbench/engine/spatial/grid-tick.ts#encodeRecordFieldDelta` reconstructs `DirtyChunks` from `record.dirtyBits` and uses that same `dirtyList()` for whichever `layer` it is asked to encode.
- `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` clears the bitset (`entry.dirty.clearAll()`) at Night close; `getGridStatus` therefore reports the same post-Night empty list for all 18 layers.
- `src/farmbench/engine/spatial/grid.ts#DirtyChunks` is a per-field bitset; there is no layer index.

## Works / broken / fix

- **Works:** chunk ids are exact 2-D chunk ids (`row * chunkCols + col`), travel with the snapshot, and use the same `gridGeometryFor` authority as allocation.
- **Caveat (F-06):** per-layer dirty lists in `get_grid_status` are identical copies of the field mask; a layer-specific write cannot be attributed to a chunk.
- **Broken for the persisted contract (F-03):** the Night commit is the checkpoint an operator inspects, and its delta is empty because Night ages the dirty bits out before the snapshot is taken (snapshot is taken in `commitSessionPhase` after the tick). A delta-aware consumer cannot tell which chunks were written on the day that just closed.
- **Fix:** snapshot the dirty set *before* Night clears it (e.g. keep `dirtyClosed` in the record) or persist the close-time chunk list in `GridTickSnapshot`; optionally add a per-layer dirty mask to `GridFieldEntry` if layer-attributed deltas are intended.

