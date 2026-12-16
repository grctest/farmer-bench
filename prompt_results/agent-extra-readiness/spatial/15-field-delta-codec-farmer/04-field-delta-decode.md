# Stage 4 — Field delta decode

Question: does replay restore a byte-identical raster without mutating the base, rejecting geometry mismatches?

## What works

- **source-verified** `grid-tick.ts#decodeFieldDelta` (:2060-2100) validates base length against both the record and the grid, rejects a chunk/lens length mismatch, decodes the packed vector, copies the base (`new Float32Array(base)`), and writes each chunk's cells back at their original indexes after checking `chunkCellRange` against the stored lens.
- **source-verified** `snapshot-delta.ts#decodeDelta` verifies the FNV checksum before returning values and does not mutate the supplied base.
- **source-verified** the CLI replay re-applies every layer delta and then verifies the per-field checksum (`grid-snapshots.ts:228-265`).

## Gaps

- The session-resume restore (`runner/dispatcher.ts:433`) calls `restoreFieldGrid` only; it does not decode the persisted deltas. Today the record's base rasters are complete, so this is masked; if deltas ever become authoritative, resume would silently miss them.

## Fix

- Route session resume through the same `restoreGridSnapshotsForReplay` helper (or drop the redundant deltas).
