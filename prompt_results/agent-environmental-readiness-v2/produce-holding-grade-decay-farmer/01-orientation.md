# Stage 1 — Orientation

**Question:** does the lot readout expose holding hours, clamp condition and projected grade before a
sale decision?

**Answer:** current grade, elapsed/window holding days and recorded temperature/RH are observable;
a *projected* produce grade / next-night loss is not available in any read-only storage slice.

## What works (source-verified)

- `get_storage_status` (`src/farmbench/tools/registry/observability.ts:234-398`) publishes per-lot
  grain risk, `rootLots` (with `holdingTempC`, `holdingRhPct`, `elapsedHoldingDays`,
  `holdingWindowDays`, `storageLossPct`) and `flowerLots`. `grainStorageView`
  (`src/farmbench/engine/observe-views-slices.ts:99`, wired at `observe-views.ts:5341`) includes
  held produce lots in `lotRows` (`observe-views-slices.ts:167-246`).
- For a produce lot that row carries `grade`, `storageLossPct`, `holdingTempC`, `holdingRhPct`,
  `ventilationOn`, `elapsedHoldingDays`, `holdingWindowDays`, `holdingWindowExceeded` and
  `enablingTool: 'hold_produce'` (`observe-views-slices.ts:223-246`). The window comes from
  `produceHoldingWindowStatus` / `produceHoldingDays` (`crop-quality.ts:733-767`), i.e. the same
  catalog profile the Night loss prices — the readout and the decay cannot drift apart.
- `harvestQualityOverlay` (`crop-quality.ts:1102-1159`) stamps the initial produce grade,
  `storability: 1`, `storageLossPct: 0`, and catalog-midpoint `holdingTempC`/`holdingRhPct`, so a
  freshly harvested lot starts with real, observable holding state.
- `hold_produce` (`src/farmbench/tools/registry/storage.ts:3123-3224`, registered via
  `storageToolEntries` at `storage.ts:2344` and `tools/registry.ts:176`) accepts validated
  temperature/RH readings and returns `projectedLossPct` and `projectedGrade` **as an action
  result**. The legacy `hold_flowers` hint resolves to this live id
  (`engine/enabling-tool-aliases.ts:5`; `lat.md/tools.md:51`).

## Gaps

- **No projected grade in a read.** `get_storage_status` has no `produceLots` slice
  (`observability.ts:370-395` returns only `lots`, `rootLots`, `flowerLots`); the observation
  storage slice shows *current* grade/loss, not what the next Night will do
  (`observe-views-slices.ts:223-246`). An agent must invoke a state-mutating tool to see a
  projection, and that projection is computed from freshly supplied readings.
- `clampCondition` is published only for root lots (`observe-views-slices.ts:210-222`); a produce
  lot's row has no clamp/structure basis, so the agent cannot see why a hold is cool or warm.
- Produce lots also fall through the generic `grainLots` map in `get_storage_status`
  (`observability.ts:277-302`, `preSaleStorageRiskView` at `drying.ts:1847-1859`), which reports
  grain-style wet-holding/mycotoxin fields for a fruit-water lot — misleading next to the produce
  row.
- The `hold_produce` projection uses raw `produceHoldingLoss` only (`storage.ts:3181-3217`), while
  Night adds a bruise/chilling floor (`crop-quality.ts:1427-1435`), so the two "projected" numbers
  can disagree (see finding L2).

## Fix

- `src/farmbench/tools/registry/observability.ts#getStorageStatus` and
  `src/farmbench/engine/observe-views-slices.ts#grainStorageView`: add a read-only `produceLots`
  row that publishes `projectedGrade`, `nextNightLossPct`, the safe temp/RH band and the
  clamp/temperature source.
- `src/farmbench/engine/crop-quality.ts`: export one `projectProduceHolding(lot, clock, readings)`
  helper used by both the read tools and `hold_produce`, so the read and write paths cannot diverge.
- Exclude `handlingClass === 'produce'` lots from the generic `grainLots` map.

## Intent cited

`lat.md/crops.md#Yield and harvest` (harvest grade/moisture), `lat.md/crops.md#Crop quality and
rotation memory` (nightly stored-quality writer), `lat.md/tool-catalog.md:82` (storage tool
surface), `lat.md/tools.md#Agent tools#Observations`.

## Evidence

**source-verified**; no runtime probe.
