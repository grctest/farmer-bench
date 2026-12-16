# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that the 1 m grid guarantee holds, or is the mechanic cosmetic?

## What works

- **source-verified** the grid tool reads live checksums (`gridLiveChecksum`), stored checksums, per-zone moisture means, LOD stats and persisted snapshots (`readLatestGridSnapshots`), so a run's 1 m allocation and ticking can be inspected.
- **source-verified** snapshots round-trip rasters, weights, accumulators, dirty bits and checksums (`spatial/io.ts#snapshotGrid`/`restoreGrid` rejects tampering), and the tick snapshots per phase through the run store.
- **committed-artifact** the cell-cap degradation is tested end to end (work-orders-zones.test.ts:680-730).

## Gaps

- **Zone geometry disagrees between the two cell authorities.** The grid world assigns zones to *rows* (`zoneStripsForField`, grid-tick.ts:571-627: full-width row strips), while coverage rasterization assigns zones to *columns* (`coverageColumnSlices`, work-orders.ts:985-1015: width slices, shared length). A cell can be in zone A for quality rollups and zone B for coverage progress.
- No test checks that zone means and zone coverage refer to the same cells.

## Fix

- Pick one zone geometry (row strips or column slices) and derive the other from it; add a test that `zoneStripsForField` and `coverageColumnSlices` agree on per-zone cell counts for a multi-zone field.
