# Stage 8 — Harvest timing: right, too early, too late

**Result: fully functional.** Gates E/R/X/F/O/S/P pass (source-verified).

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Harvest window Sep 15 – Oct 31 | `sorghum.json#harvest.window`; `catalog/crops.ts#cropCalendarWindow` | source-verified |
| Field moisture 20–26%, ideal 13–14%, safe 13–13.5%, severe 18%, 56 lb/bu | `catalog/data/grain-handling.json#sorghum` profile (`typical_harvest_moisture_pct`, `ideal_harvest_moisture_pct`, `safe_storage_moisture_pct`, `elevator_severe_moisture_pct`, `test_weight_lb_per_bu`) | source-verified |
| Moisture forecast / coupled loss | `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `#estimateFieldHarvestMoistureWithHumidityPct`, `#moistureCoupledHarvestLossPct`; live at `crop-completion-harvest.ts:755-815` and `crop-zone-commit.ts:336/605` | source-verified |
| Drydown and moisture dockage | `harvest.ts#drydownMoisture`, `#moistureDiscountCents`; `drying.ts#estimateDrying` | source-verified |
| Shatter and lodging | `timing-curves.ts#shatterLossFactor` (advisory alias); live `engine/yield.ts#lodgingStressFactor` and `harvest.ts#harvestShatterFactor` via `crop-completion-harvest.ts:816-823`; nightly `phenology.ts#standingShatterPct` at `:809-812` | source-verified |
| Severe gate enforced at every outlet | `elevator.ts#assertLotSaleable` / `#elevatorMoistureDisposition` with profile severe=18; callers in `tools/registry/{logistics.ts:1473, market-channels.ts:826, markets-specialty.ts:928, markets-tool-sell-spot.ts:483}` | source-verified |
| Grade ceiling from crop's ideal moisture | `crop-quality.ts#grainMoistureBandsForCrop` (`min(15.5, idealMax 14) = 14`), used at `crop-completion-harvest.ts:1460` | source-verified |
| Drydown forecast visible before booking combine | `tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor`; `get_field_status` predicted harvest moisture | source-verified |

## Full trace

- **Public tools.** `harvest_field` (field_work, phase A/E), `get_field_status`,
  `get_crop_guide`, `predicted_harvest_moisture` (`w3-read-tools`),
  `manage_harvest` (custom crew/cart/straw), `dry_batch` (via `manage_storage`).
- **Registration/availability.** Single entries; `harvest_field` books via
  `tools/registry-work-order-harvest.ts#createHarvestWorkOrder`; phase locks apply.
- **Handler.** `crop-completion-harvest.ts#applyHarvestCompletion`.
- **Engine mutation.** `estimateHarvestMoisture` (weather-driven),
  `settledHarvestMoisturePct`, `harvestLossPct`, `calibratedShatterFactor`,
  `harvestedYield`, `settleCropNutrientsAtHarvest`, `harvestToInventory` mint one
  integer-bushel lot with persisted `moisturePct`, `testWeight`, `grade`.
- **Scheduler/Night caller.** Harvest completion via scheduler work-order hook;
  Night `market-system.ts#advanceWetHoldingClocks` + `drying.ts#grainNightShrinkLoss`
  continue the moisture clock after harvest.
- **Persisted state/invariants.** `InventoryLot.quantity`, `.moisturePct`,
  `.testWeight`, `.grade`, `.wetHoldingHours`, `.storageQuality`;
  `assertStateInvariants` checks quantity/moisture bounds.
- **Observation/alert.** `get_field_status` publishes `predictedHarvestMoisturePct`,
  `moistureCoupledHarvestLossPct`, `qualitySplit` (settled moisture, test weight,
  field-side loss) via `observe-views.ts#harvestExplainView`; `observe-alerts.ts`
  flags late-standing and frost-risk harvests.
- **Ledger/NAV.** Harvest posts custom-work/crew costs; lot `valueCents` enters NAV
  through `scoring.ts#collectRawSums` and later settlement through
  `market-sale-paths.ts#settledLotPriceCents`.

## Source-derived note (not runtime-probed)

At 20–26% field moisture and a 0.4–0.6%/day catalog drydown rate, reaching the
13–13.5% safe band takes roughly 12–32 field-days depending on rain; the
`estimateFieldHarvestMoisturePct` loop applies the base-10 temperature factor and
pauses drydown on rain days. The exact day depends on the seeded weather; not probed.
