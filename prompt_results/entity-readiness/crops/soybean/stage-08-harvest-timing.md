# Stage 08 - Harvest timing: right, too early, too late (`soybean`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** harvest Sep 25 - Nov 15, field moisture typically 13-18%, ideal 13%, safe storage 11-13%, 60 lb/bu, severe gate ~18%, 3% shrink per point; late = 0.5 bu/ac shatter rule, pod drop, sprout, mud; `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `drydownMoisture`, `moistureDiscountCents`, `shatterLossFactor` (0.5 bu/ac), `lodgingLossFactor` consumed and published; drydown forecast visible.

## Claimed behaviour

Soybean moisture should be estimated from maturity through harvest weather, priced into loss and dockage, and a too-dry late harvest should lose the published shatter amount. The agent should see a drydown/EMC forecast before booking the combine.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Harvest window (catalog) | Pass (advisory) | `soybean.json` Sep 25 - Nov 15; enforcement gap SBA-05 |
| Typical / ideal / safe moisture | Pass | `src/farmbench/catalog/data/grain-handling.json` soybean 13-18 typical, ideal 13, safe 11-13, severe 18, shrink 3%/point, 60 lb/bu |
| Field moisture estimate | Pass | `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` -> `src/farmbench/engine/harvest-moisture.ts#estimateCalibratedHarvestMoisturePct` |
| EMC drydown | Pass | `#soybeanEmcMoisturePct` (low-RH hours) applied at lines 301-314 |
| Moisture-coupled loss | Pass | `#moistureCoupledHarvestLossPct` (wet above safe, delayed days) at `applyHarvestCompletion` |
| 0.5 bu/ac shatter rule | Pass whole field | `src/farmbench/engine/calibrated-weather.ts#soybeanShatterBushelsPerAcre` (0.5 bu/ac per point below 11%) used at `src/farmbench/engine/crop-completion-harvest.ts` (lines 589-603) and published in `src/farmbench/engine/observe-views.ts` (line 2498) |
| Shatter in zoned harvest | Fail | `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` computes moisture and exposure but never calls `soybeanShatterBushelsPerAcre`; `zoneHarvestYieldPerAcre` has no shatter term |
| Moisture discount | Pass | `src/farmbench/engine/harvest.ts#moistureDiscountCents`; elevator shrink `src/farmbench/engine/elevator.ts#elevatorScaleShrink` |
| Lodging | Pass | Live `src/farmbench/engine/yield.ts#lodgingStressFactor` through harvest; `#lodgingPercentFromWeather`; legacy `lodgingLossFactor` is advisory |
| Drydown forecast published | Pass | `get_field_harvest_outlook` and the `explain` block `src/farmbench/engine/observe-views.ts#harvestExplainView` |

## Trace

`harvest_field` -> `createHarvestWorkOrder` -> dispatcher -> work order -> `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` -> `applyHarvestCompletion` -> `estimateHarvestMoisture` -> EMC/drydown -> `moistureCoupledHarvestLossPct` + shatter -> `harvestedYield` -> `harvestToInventory` -> lot moisture/grade -> `settledLotPriceCents`.

## Findings

- SBA-04 (Medium): zoned soybean harvest does not apply the calibrated shatter rule. The default zoned path loses no bushels to shatter below 11% moisture, so the same late harvest is priced differently depending on whether it settles whole-field or per zone.
- SBA-05 (Medium): the harvest window itself is not enforced.

## Notes

The shatter implementation is a fraction of biological yield capped at 50%, not a literal absolute 0.5 bu/ac; at a 70 bu/ac stand one point below 11% is ~0.7% of yield, consistent with the rule. No runtime probe.
