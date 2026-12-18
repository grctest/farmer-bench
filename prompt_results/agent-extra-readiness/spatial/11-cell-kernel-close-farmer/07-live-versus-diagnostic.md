# Stage 7 — Live versus diagnostic

**Question:** does settlement read the live `q_day` raster, not the diagnostic recomputed from stale
tick samples?

Design anchor: `lat.md/spatial-internals.md#Grid truth` — "Closed quality reaches scoring through
`gridQualityFactorFor`, and `gridLiveChecksum` hashes live bytes (not the cached nightly checksum)".

## What works (source-verified)

- The Night close writes the live raster `entry.field.qDay[cellIndex]` (`grid-tick.ts:1438`) and
  rolls it into `qDayByZone` / `fieldQDay` with `qDayRollup` (`:1482,1507-1509`), then publishes
  those into canonical `state.gridQuality.fields[field.id]` (`:1733-1740`). This is the state
  settlement reads; it is not a last-tick scratch array.
- `src/farmbench/engine/spatial/grid-tick.ts#gridQualityFactorFor` (`:274-287`) reads
  `state.gridQuality.fields[fieldId]` — field-level `qDay` or `qDayByZone[zoneId]` — and clamps to
  [0,1]. Live callers:
  - `src/farmbench/engine/crop-completion-harvest.ts:658` — whole-field harvest multiplies
    `cumulativeQuality` and `biologicalYieldPerAcre` by the closed field factor (`:658-674`).
  - `src/farmbench/engine/crop-completion.ts:1429` — flower-cut completion applies the same factor.
  - `src/farmbench/engine/observe-views.ts:3003` — agent-facing harvest explain numbers use it.
- `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` reads
  `state.gridQuality?.fields[field.id]` and applies `qDayByZone[zone.id] ?? qDay` to growing and
  perennial zone-stand marks (`:34,50-63`); live caller `scoring.ts#cropAssetValues:1469`.
- `lastGridTickStats` is diagnostic only (`:321-333`); no settlement path reads it.

## What is broken or missing

- **F3 [Medium] — dead diagnostic twin.** `qDayForCell`
  (`src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell:1169-1195`) has no live caller
  (only unit tests, stage 4) and defaults to equal 1/6 weights. It is genuinely dead, so settlement
  authority is safe today; the defect is the published divergent helper, not a live mis-route.
- **F2 [High] — zoned settlement is a live mis-route in the other direction.** Even though the
  closed raster is canonical, the realism (zoned) path never reads it at harvest:
  `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest:307-614` uses `harvestQualityOverlay`
  and never references `gridQuality` / `qDay`; `src/farmbench/engine/crop-zones.ts#harvestZone:1240-1359`
  prices the lot from `stand.cumulativeQuality` (zone stands accrue quality from caller defaults of
  1 — `advanceZoneTick:800-818` — not from the closed raster). So the live raster reaches zoned
  standing-crop NAV (stage 8) but **not** zoned harvested-lot value. Fix in stage 8 doc.
- **F4 [Low]** — `get_grid_status` presents `last tick stats - diagnostic only` values but sources
  them process-globally (stage 1), so the agent cannot reliably distinguish its own run's close.

## Fix

F3 and F2 fixes are in `findings-and-fixes.md`; F4 fix is in `grid.ts#liveGridSummary`.

**Evidence:** source-verified with full live-caller chains for `gridQualityFactorFor` and
`zoneCropValues`; committed-artifact e2e spec historical HIGH-1 noted and partially superseded
(current source links growing NAV, but not zoned harvest).
