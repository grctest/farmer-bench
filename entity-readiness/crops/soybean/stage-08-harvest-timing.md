# Stage 8 — Harvest timing: right, too early, too late

Field-moisture estimation, EMC drydown, moisture shrink, the calibrated 0.5 bu/ac shatter rule and lodging/delay losses are consumed at settlement and partly published.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Window Sep 25–Nov 15; 13–18% typical, 13% ideal, 11–13% safe, 60 lb/bu, 18% severe, 3¢/pt shrink | committed-artifact | PASS | `grain-handling.json:28-47` |
| `estimateFieldHarvestMoisturePct` + humidity/EMC consumed | source-verified | PASS | `harvest-moisture.ts#estimateCalibratedHarvestMoisturePct:239-284`; `crop-completion.ts:831-837` |
| Shatter 0.5 bu/ac below 11% moisture consumed | source-verified | PASS | `calibrated-weather.ts#soybeanShatterBushelsPerAcre:468-478`; `crop-completion.ts:853-872` |
| `moistureCoupledHarvestLossPct`, `drydownMoisture`, `moistureDiscountCents`, `lodgingLossFactor` | source-verified | PASS | `harvest-moisture.ts`, `harvest.ts#drydownMoisture#moistureDiscountCents`, `yield.ts#lodgingStressFactor`; used in `crop-completion.ts:841-852` |
| Drydown forecast visible before booking combine | source-verified | PARTIAL | `get_field_status` advertises seven-day predicted harvest moisture (`observability.ts:190`); no explicit drydown-forecast tool |
| Early harvest dockage/immature-bean test-weight loss | source-verified | PARTIAL | grade/test-weight path exists (`crop-quality.ts#grainTestWeightBand:864-883`); immature-bean dockage not a named soybean variable |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` (observe, `*`, read-only) publishes seven-day predicted harvest moisture; `harvest_field` requires `field_id|fieldId` (`registry.ts:277`); `configure_machine` accepts concave/fan/speed; `schedule_delivery`/`sell_spot scheduleHaul:true` logistics.
- **Registration/availability predicate.** Single registrations (`registry.ts:114-193`); uniqueness `registry.ts:432-441`; phase/capacity gates `registry.ts:498-517`.
- **Handler.** `applyHarvestCompletion` rejects pre-maturity (`crop-completion.ts:788-792`), requires compatible base price unit (`793-795`), computes `harvestMoisturePct` via `estimateHarvestMoisture` with handling profile and field microclimate (`831-837`), `daysDelayed`, moisture loss and shatter.
- **Engine mutation.** `biologicalYieldPerAcre` → `harvestedYieldPerAcre` with `(1-loss) * calibratedShatterFactor` (`crop-completion.ts:817-872`); lot created with grade/moisture/test weight; nutrient export settled (`873-879`).
- **Scheduler/Night caller.** Harvest work order runs through `runScheduler` with header/machine gates (`registry-work-order-activation.ts:837-852`); no separate night harvest.
- **Persisted state + invariants.** Graded `InventoryLotState` with moisture/grade; `assertStateInvariants` checks non-negative safe-integer quantities and lot uniqueness (`invariants.ts:11`).
- **Observation/alert.** `get_field_status` predicted moisture is the forward-looking read; frost/sprout alerts from `buildObservation`.
- **Ledger/NAV settlement.** `moistureDiscountCents` shrink at elevator sale (`sell_spot` scale ticket), grade haircut via `settledLotPriceCents`; lots contribute to NAV.
- **Exact source symbols.** `harvest-moisture.ts#estimateFieldHarvestMoisturePct#estimateCalibratedHarvestMoisturePct#moistureCoupledHarvestLossPct`, `calibrated-weather.ts#soybeanShatterBushelsPerAcre`, `harvest.ts#drydownMoisture#moistureDiscountCents`, `crop-completion.ts:831-872`, `crop-quality.ts#grainTestWeightBand`.
- **Evidence class.** Committed-artifact for handling profile; source-verified for settlement; runtime not re-probed.

## Stage verdict

**Fully functional (timing physics)** — with a Low observation/documentation gap (immature-bean dockage, calibrated-vs-catalog typical moisture 11–16 vs 13–18).
