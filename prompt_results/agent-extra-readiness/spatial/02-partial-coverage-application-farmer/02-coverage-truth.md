# Stage 2 — Coverage truth

Question: does rasterizing a half-field pass mark only worked cells, and is that mask carried into the application rather than discarded?

## What works

- **source-verified** `rasterizeOrderCoverage` (work-orders.ts:1018-1050) marks only the worked
  prefix per zone column strip in a fresh mask, and `rasterizePasses` marks those cells dirty.
- **source-verified** zone progress is the per-zone truth (`zoneProgress` 0..100), and the D/E
  commit derives `workedFraction` from it (`crop-zone-commit.ts:170-175`).

## Gaps

- **The mask is discarded at the application boundary.** `applyZoneDECommit` passes
  `targetZoneIds` plus `workedFraction` to `applyFertilizerToZones`/`applyManureToZones`
  (`crop-zone-commit.ts:1403`, `:195`), not the cell mask; those helpers apply the full rate to
  whole target zones (`spatial-nutrients-spray-health.ts:519-580`, `:1003-1130`). So a partially
  worked zone is treated as fully worked at a capped rate, not as a per-cell mask.

## Fix

- Pass the `DirtyChunks`/mask (or per-zone cell indexes) into the deposit helpers and apply per cell, or document that zone granularity is the contract and drop the mask cross-check.
