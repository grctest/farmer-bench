# Gate 3 — Progressive and bounded (soybean)

Pod loss, shatter, moisture, spoilage and pest losses worsen with exposure under documented clamps and integer settlement, with no instant reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Late plant, withheld pod-fill irrigation, too-fast combine, skipped scouting and damp bin entry are expressible through published order schemas. | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines` |
| Registration/availability predicate | Field-work and scheduler verbs available throughout the season; storage verbs gated by bin capacity. | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/storage.ts#storageToolEntries` |
| Handler | `applyCropWorkOrderCompletion` applies planting fitness and harvest shatter/moisture loss once; `combineLossFromSettings` cracks grain at high speed and docks it. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/harvest.ts#combineLossFromSettings` |
| Engine mutation | `calibratedPlantingYieldFactor('soybean')` (window DOY 140–156, late tiers 0.004 then 0.012/day); `frostKillFactor`; `WATER_STRESS_KY`/`etDeficitYieldFactor` at pod fill; `floweringHeatYieldFactor`; `diseaseInfectionPressure`/`pestGraduatedLossShare`; `beeHazardYieldFactor`; `soybeanShatterBushelsPerAcre` (0.5 bu/ac rule, factor floored at 0.5); `grainNightShrinkLoss`/`binSpoilageLossBu`. | `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor`, `src/farmbench/engine/timing-curves.ts#frostKillFactor`, `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `src/farmbench/engine/calibrated-weather.ts#soybeanShatterBushelsPerAcre`, `src/farmbench/engine/drying.ts#grainNightShrinkLoss` |
| Scheduler/Night caller | `createAgronomySystem` folds stress into `dailyQualityProduct`; night storage advances wet clocks and shrink; `runTick` fixes ordering. | `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `src/farmbench/engine/phenology.ts#dailyQualityProduct`, `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Stand quality product, `infectionPressure`, soil N, lot `moisturePct`/`wetHoldingHours`/`grade` accumulate and survive ticks. | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `src/farmbench/engine/pests.ts#advancePestPressure` |
| Observation/alert | `waterStressKyDiagnostics`, `pestObservationAlerts`, `pollinationSensitivity` hive alerts and `grainStorageRiskReadout` publish the worsening trend. | `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`, `src/farmbench/engine/bees.ts#pollinationSensitivity`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | `replantEconomics`, corrective spray (respecting `bloomSprayHiveRisk`), `planDryerBatch` and aeration reduce future loss with residual history. | `src/farmbench/engine/timing-curves.ts#replantEconomics`, `src/farmbench/engine/bees.ts#bloomSprayHiveRisk`, `src/farmbench/engine/drying.ts#planDryerBatch` |
| Buyer/disposal gate | Mycotoxin index capped 0–100, sample at ≥50; soybean severe moisture 18% and safe storage 11–13% are committed; harvest quantity rounded to safe integers. | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `src/farmbench/catalog/data/grain-handling.json`, `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Ledger/NAV settlement | `harvestToInventory` safe-integer quantity, `consumeInventoryQuantity` integer removal, NAV from persisted quality. | `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/scoring.ts#computeNav` |

Caveats: `lodgingLossFactor` and `waterStressFactor` remain advisory aliases (as in corn); live paths are `lodgingStressFactor` and the `WATER_STRESS_KY` ET curve. Soybean's 0.5 bu/ac shatter rule is live at `crop-completion-harvest.ts`, not advisory.

Verdict: Fully functional
Evidence class: source-verified
