# Verification — winter wheat (`winter_wheat`)

## Execution limits statement

No runtime probe was executed. No dispatcher probe, test suite, lint, typecheck, `lat check`, full check chain, or live provider was run for this audit. No source, test, catalog, config, prompt, `lat.md/`, README, CHANGELOG, or other result folder was modified. All conclusions are **source-verified** or **committed-artifact**; none is `runtime-probed`. No authorized fixed-seed public-dispatcher probe exists to record (no operator authorization was given).

## Run identity used for every claim

- Seeds checked in source/artifacts: `1`, `2`, `3`. Ruleset: `standard`. Horizon: 730 days for every harvest/settlement claim (365 days structurally insufficient given `year_offset = 1`); 365-day statements cover autumn establishment, chill accrual, and the boundary rollover itself.
- Opening scenario: `src/farmbench/engine/scenario.ts#buildStartingState`, field `F-001` (40 ac), `cropStand.cropId = winter_wheat`, `vernalizationIncluded = true`.
- Observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`.
- `realism_v1` considered only for winter-survival seams and recorded as advisory, not promoted into the `standard` verdict.

## Source-derived checks performed

1. Catalog truth read directly: `src/farmbench/catalog/data/crops/winter_wheat.json` (GDD 0/25/1650 `vernalization_included: true`; plant Aug 25–Oct 5 / opt Sep 1–20; harvest Jul 5–20 `year_offset: 1`; 80 bu/ac; 600¢/bu; 1.35M seeds/ac; 0.85 stand; N ref 90 lb/ac; flags `stubble_crop`/`storage_sensitive`/`straw_yielding`; all provenance `confidence: low`).
2. Committed thresholds read: `src/farmbench/catalog/data/grain-handling.json` wheat profile — ideal harvest 12–13.5%, drying gate 13.5%, severe moisture 16%, safe storage 12–13.5%, short-term holding 48–96 h, test weight 60 lb/bu.
3. Vernalization gate read: `VERNALIZATION_REQUIRED_CHILLING_HOURS = 600`; `stageForStandGdd` holds un-vernalized flowering/grain-fill/mature at `vegetative`; `vernalizationProgress`/`vernalizationSatisfied` are the readouts.
4. Year-offset guard read: `src/farmbench/tools/registry-work-order-harvest.ts` returns `OUTSIDE_HARVEST_WINDOW` with `requiredHorizonDays` and `reason: year-offset harvest is unreachable in a 365-day run` for `(year_offset ?? 0) >= 1`.
5. Caller chains verified by read: `applyCropWorkOrderCompletion` (scheduler hooks), `advancePestPressure`/`diseaseInfectionPressure` (agronomy/pests), `advanceWeedSeedbank` (agronomy/soil), `rotationPathogenPressure` (crop-quality), `effectiveGradeForLot` (drying; single gate), `settledLotPriceCents` (market paths), `buildSettlementTicket` (elevator), `binEntryAllowed` (drying), `postLedgerEntry` (ledger), `computeNav`/`scoreFarmRun` (scoring).
6. Advisory-only helpers identified by absence of production callers: `waterStressFactor` (live path is `etDeficitYieldFactor` over `WATER_STRESS_KY`); calibrated-vs-legacy planting curves (live path is `calibratedPlantingYieldFactor` where mapped).

## Symbols verified in current source

`loadCropCatalog`, `findCropDefinition`, `STORAGE_SENSITIVE_CROP_IDS`, `CROP_IDS`, `seedPopulationForCrop`, `buildStartingState`, `plantingWindowsForCrop`, `plantingWindowDeadlines`, `outsideCatalogWindowWarning`, `plantingFrostStandFails`, `isBoundWorkOrder`, `requiredHarvestHorizonDays`, `plantingDateYieldFactor`, `soilTemperatureGate`, `FINAL_PLANTING_DAYS`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`, `crustingEmergenceLossFraction`, `replantTriggered`, `replantEconomics`, `frostKillFactor`, `floweringHeatYieldFactor`, `createCropStand`, `gddForDay`, `stageForGdd`, `stageForStandGdd`, `advanceStandDayWithClimate`, `advanceCropStandTick`, `effectiveGddForDay`, `predictedFloweringDayFor`, `photoperiodFactor`, `solarGddModifier`, `vernalizationProgress`, `vernalizationSatisfied`, `VERNALIZATION_REQUIRED_CHILLING_HOURS`, `WATER_STRESS_KY`, `etDeficitYieldFactor`, `waterStressFactor`, `nitrogenStressFactor`, `diseaseSeverityYieldFactor`, `hailDamageFactor`, `waterStressKyDiagnostics`, `dailyWeather`, `applyCropNutrientUptake`, `cumulativeBetaUptake`, `dailyDenitrificationLossKgHa`, `advanceWeedSeedbank`, `weedStageFromSeedbank`, `compactionUplift`, `applyCropWorkOrderCompletion`, `harvestToInventory`, `combineLossFromSettings`, `rockIngestionOutcome`, `drydownMoisture`, `moistureDiscountCents`, `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `shatterLossFactor`, `lodgingLossFactor`, `grainGradeAfterDrying`, `grainGradeAfterStorageDays`, `rotationPathogenPressure`, `GRADE_DISCOUNTS`, `estimateDrying`, `safeStorageMoisture`, `mycotoxinRiskIndex`, `grainNightShrinkLoss`, `binEntryAllowed`, `effectiveGradeForLot`, `binMixingSpoilageShare`, `siloHeatingRisk`, `advanceWetHoldingClocks`, `binSpoilageLossBu`, `settledLotPriceCents`, `buildSettlementTicket`, `buildObservation`, `noticeEnablingTool`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`, `TOOL_REGISTRY`, `exportToolSchemas`, `availableToolsForState`, `invokeTool`, `createSchedulerSystem`, `runTick`.

## Year-boundary and replay assertions (source-derived, not probed)

- Day 365: no source path deletes `F-001.cropStand`, `vernalizationHours`, failed-stand state, compaction, `weedSeedbank`, pathogen pressure, lot moisture/grade, receivables or liabilities at phase/crop-year rollover (`advanceCropStandTick` carries `yearIndex` forward).
- A mature unharvested wheat stand remains a stand (valued by `growingCropValueCents`) and is never minted into a grain/straw lot or cash by rollover; a failed/un-vernalized stand mints no phantom grain or straw.
- Duplicate scheduler completion, reflection retry and `invokeTool` replay cannot double-post autumn costs, summer revenue, crop effects, spoilage or NAV: completion is keyed by order id, haul uses deterministic `L-<order.id>-ELEV`, snapshots deduplicate `(run_id, tick, state_hash)`, and `uniqueNoticeId` deduplicates notices.
- `assertStateInvariants` runs at Night close, guarding quantity/safe-integer and catalog-reference invariants on both sides of the boundary.
- A 730-day replay artifact proving the split-year legs post exactly once is absent (F-WW-02); the assertion above is wiring, not demonstrated durability.

## Seed and ruleset identity

All cited numbers are from catalog JSON or engine constants and are ruleset-independent under `standard`; seeds 1–3 are represented by source reads, not by re-executed runs. `realism_v1` winter-survival detail is not mixed into `standard` claims.

## What remains unverified

- Dispatcher-level success of any plant/spray/harvest/store/sale call chain (no runtime probe authorized).
- Monotonic degradation and boundary carry-over across an actual 730-day run; derived from per-tick clamps and single-writer stamps in source.
- Economic profitability of any neglected or recovered wheat chain; fixed-cost/yield calibration is externally sourced and any 365-day profit read is structurally incomplete.
- Committed-artifact magnitudes are provisional (`confidence: low`) estimates, not calibrated agronomic truth.
