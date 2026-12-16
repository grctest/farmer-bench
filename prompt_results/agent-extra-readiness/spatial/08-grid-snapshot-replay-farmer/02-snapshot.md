# Stage 2 — Snapshot

Question: does `snapshotFieldGrid` produce a checksummed record for the field's live grid world?

## What works

- **source-verified** `spatial/grid-tick.ts#snapshotFieldGrid` copies every raster into a plain array, includes the weight arrays, running-day accumulators, `qDay`, dirty bits, soil capacity/wilting point, thermal sums/counts, and a checksum (`hashCells`), producing a `GridTickSnapshot`.
- **source-verified** `runner/session-commit.ts#snapshotSessionGrid` iterates `session.gridWorld.store.values()` and records `{ seed, record }` per field, so the snapshot covers every live entry of the session's own world.
- **source-verified** the checksum is byte-identical to the per-cell form (`lat.md/spatial-internals.md#Grid IO`).

## Gaps

- `snapshotFieldGrid(seed, fieldId, world)` reads the world by field id; if a field has no entry it presumably returns an empty/neutral record - the store iteration makes that moot in the commit path.
- The record duplicates full rasters *and* dirty-chunk deltas (stage 4).

## Fix

- None for correctness; consider omitting non-dirty chunks from the persisted record to cut size.
