# Stage 4 — Raster independence

Question: mutate session A's moisture; does session B's raster and checksum stay byte-identical?

## What the source shows

- Each world allocates its own `FieldGrid` through `allocFieldGrid` (`src/farmbench/engine/spatial/grid-tick.ts:487-493` → `src/farmbench/engine/spatial/layers.ts:108`), which creates fresh typed arrays per call.
- `restoreFieldGrid` also allocates fresh rasters and copies snapshot arrays element-wise (`grid-tick.ts:1489-1530`), so a restored session does not share buffers with the persisted record.
- `gridLiveChecksum(world)` hashes only that world's store (`grid-tick.ts:253-285`), so a mutation in A changes A's checksum and cannot change B's.
- Transactional rollback clones entries with `structuredClone` and sliced arrays before restoring them (`src/farmbench/runner/session-snapshot.ts:38-63`, `141-148`), so a rollback in one session cannot alias another's arrays.

## Verdict

**PASS by construction.** No code path shares a raster buffer between worlds; independent allocation and deep cloning are the only producers.
