# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that LOD coarsening is bounded, warned and replayable, or are the helpers advisory-only?

## What works

- **source-verified** LOD is enforced at the live allocation path (`gridEntryFor`, grid-tick.ts:680-730) with a stored warning and a state notice; the grid status tool reports the degradation.
- **source-verified** the delta codec is on the persisted snapshot path (`encodeAllLayerDeltas` → `persistGridSnapshots` → `restoreGridSnapshotsForReplay`), not only in tests.
- **committed-artifact** determinism tests cover the diff and codec helpers.

## Gaps

- **Mid-run LOD change discards raster state.** When the decided `cellM` differs from an existing entry (or the memory check fails), `gridEntryFor` allocates a brand-new field and re-seeds soils instead of resampling the old rasters (`grid-tick.ts:700-728`). `spatial/layers.ts#resampleFieldGridToCellM` exists for exactly that but has no caller in `src/` or `scripts/` (grep). A later decision change silently resets accumulated moisture, nutrients and quality.
- No committed end-to-end replay test drives a delayed delta restore.

## Fix

- On an existing entry whose `cellM` changes, call `resampleFieldGridToCellM` (and preserve dirty bits/accumulators) instead of `allocFieldGrid` + `seedSoils`; add a test that a forced second LOD decision keeps raster state.
