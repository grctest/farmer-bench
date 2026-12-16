# Stage 4 — Hashing

Question: changing one non-moisture layer, does the cell checksum change, proving the hash covers it?

## What works

- **source-verified** `hashCells(grid, LAYER_NAMES.map(name => field.layers[name]))` is the allocation checksum (`grid-tick.ts:714-720`) and the Night refresh (`refreshChecksum`, :752-759), so all 18 layers are hashed, not just moisture.
- **source-verified** `gridLiveChecksum(world)` hashes the live bytes of every entry, so a dropped zone write shows up immediately (`lat.md/spatial-realism.md#Grid truth`).
- **source-verified** `gridSnapshotChecksumV2` folds rasters, weights, running channels, qDay and dirty bits for snapshot integrity (`io.ts`, persistence-formats.md#Grid snapshots).

## Gaps

- The checksum is refreshed only at allocation and on a Night close with closed cells > 0 (`grid-tick.ts:1600-1602`); a mid-day change to a non-moisture layer is not reflected in `entry.checksum` until Night, so comparing stored checksums mid-day can miss it (the live checksum does not).

## Fix

- Document that `checksum` is the last-close archive checksum and `liveChecksum` is the current one; compare the latter for mid-day verification.
