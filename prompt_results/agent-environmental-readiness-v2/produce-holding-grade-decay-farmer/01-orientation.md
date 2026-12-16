# Stage 1 — Orientation

Question: does the lot readout expose holding hours, clamp condition and projected grade before a sale decision?

## What works

- **source-verified** `storageQuality` carries `storedYearIndex`/`storedDay`, `storageLossPct`,
  `clampCondition`, `holdingTempC`/`holdingRhPct`, `chillingPct` and `cropId`, and
  `produceHoldingWindowStatus(lot, clock)` reports the catalog window, elapsed days and
  exceeded flag.
- **source-verified** `get_storage_status` projects stored lots with their quality and holding window, and the web storage desk shows holding-window risk lots.
- **source-verified** `harvestQualityOverlay` stamps the produce lot's initial grade and storage quality at harvest, so the lot starts with a real profile.

## Gaps

- The storage slice has no *projected* produce grade or next-night loss (prompt's "[Medium]" caveat).
- `clampCondition` for a produce lot is not shown with its multiplier, and the temp/RH band source is not labelled.

## Fix

- `src/farmbench/tools/registry/storage.ts#storageToolEntries`: publish `projectedGrade`, `nextNightLossPct` and `clampMultiplier` per produce lot.
