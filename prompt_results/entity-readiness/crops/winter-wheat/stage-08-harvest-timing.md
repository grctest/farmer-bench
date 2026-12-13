# Stage 08 - Harvest timing: right, too early, too late (`winter_wheat`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** harvest Jul 5-20 with `year_offset = 1`; field moisture typically 18-23%, ideal/safe 12-13.5%, 60 lb/bu, 16% severe gate; early = drying bill/shrink/immature/low test weight; late = shatter/lodging, sprout damage, DON; `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `drydownMoisture`, `moistureDiscountCents`, `shatterLossFactor`, `lodgingLossFactor` and sprout path consumed and published; drydown forecast visible; Day-365 boundary does not reset the mature stand.

## Claimed behaviour

A wet harvest should sprout the grain and raise DON; a late harvest should lose bushels to shatter/lodging; the stand should survive into year 1.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Harvest window (catalog) | Pass (definition) | Jul 5-20, `year_offset: 1` |
| Window enforced whole-field | Fail | WW-03 ordinal bug; WW-01 horizon |
| Window enforced zoned | Fail (ignored) | `src/farmbench/engine/crop-zones.ts#isZoneHarvestReady` -> `isZoneMature` only; no calendar window |
| Stand survives boundary | Pass | `advanceFieldCrop` keeps annual stands at day 365 |
| Moisture estimate | Pass | `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` -> `estimateCalibratedHarvestMoisturePct` |
| Moisture-coupled loss | Pass | `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` |
| Sprout damage | Pass | `src/farmbench/engine/harvest.ts#sproutDamagePctForHarvest` for `winter_wheat`, used in whole-field (line 1219) and zoned (`settleZonedHarvest`, line 536); grade `sprout_damaged`/`US No. 3` and a value haircut |
| DON / Fusarium | Pass | disease pressure -> `donRiskPct` -> `donAdjustedMycotoxinRisk`; sample grade at >= 50 |
| Shatter | Pass | `src/farmbench/engine/timing-curves.ts#shatterLossFactor` (whole field; not the calibrated soybean-only branch) |
| Lodging | Pass | live `src/farmbench/engine/yield.ts#lodgingStressFactor`; `winter_wheat` susceptibility 0.9; legacy `lodgingLossFactor` is advisory |
| Moisture discount / shrink | Pass | `src/farmbench/engine/harvest.ts#moistureDiscountCents`; `elevatorScaleShrink` (winter wheat has no catalog shrink % so shrink is zero unless a rate is supplied) |
| Drydown forecast | Pass | `get_field_harvest_outlook`; `harvestExplainView` |

## Trace

`harvest_field` -> `createHarvestWorkOrder` -> window/trafficability/maturity gates -> scheduler -> `applyCropWorkOrderCompletion` -> `applyHarvestCompletion` -> moisture/delay/sprout/DON/shatter/lodging -> `harvestToInventory` -> lot -> `settledLotPriceCents`.

## Findings

- WW-01, WW-03, WW-04 (window reachability and enforcement) are the material defects.
- Positive: the sprout-damage and DON path is genuinely wired on both whole-field and zoned paths.

## Notes

The catalog has no shrink percentage for winter wheat (`elevator_shrink_pct_per_moisture_point: null`), so moisture shrink is not charged unless a caller supplies a rate; this differs from soybean's 3%/point and is worth knowing at the elevator. No runtime probe.
