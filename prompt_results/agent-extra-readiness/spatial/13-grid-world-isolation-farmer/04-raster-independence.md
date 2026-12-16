# Stage 4 — Raster independence

Question: mutating session A's moisture, does session B's raster and checksum stay byte-identical?

## What works

- **source-verified** each world entry owns its own `FieldGrid` with separately allocated typed arrays (`allocFieldGrid` creates new arrays per entry, `layers.ts:161-215`), and nothing shallow-copies a grid between worlds.
- **source-verified** `gridLiveChecksum(world)` hashes only that world's entries (`spatial-realism.md#Parallel determinism and caching`), so A's mutation cannot change B's checksum.
- **source-verified** snapshots copy arrays (`snapshotFieldGrid` copies into plain arrays), and restore allocates fresh rasters (`spatial/io.ts#restoreGrid`), so persisted state does not alias live state.

## Gaps

- The same `FieldGrid` object could in principle be shared if a caller passed A's entry into B's world; the store API is keyed, so that requires deliberate misuse.

## Fix

None required.
