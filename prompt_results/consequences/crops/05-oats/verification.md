# Verification — oats (`oats`)

## Execution limits statement

No runtime probe was executed. No dispatcher probe, test suite, lint, typecheck, `lat check`, full check chain, or live provider was run for this audit. No source, test, catalog, config, prompt, `lat.md/`, README, CHANGELOG, or other result folder was modified. All conclusions are **source-verified** or **committed-artifact**; none is `runtime-probed`. No authorized fixed-seed public-dispatcher probe exists to record (no operator authorization was given).

## Run identity used for every claim

- Seeds checked in source/artifacts: `1`, `2`, `3`. Ruleset: `standard`. Horizon: 365 days, with 730 days for year-boundary and next-season assertions.
- Opening scenario: `src/farmbench/engine/scenario.ts#buildStartingState`, field `F-001` (40 ac), `cropStand.cropId = oats`.
- Observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`.
- `realism_v1` considered only for cool-site and wet-harvest seams and recorded as advisory, not promoted into the `standard` verdict.

## Source-derived checks performed

1. Catalog truth read directly: `src/farmbench/catalog/data/crops/oats.json` (GDD 4.4/29/1100, no vernalization; plant Mar 20–Apr 25 / opt Apr 1–15; harvest Jul 5–25 `year_offset: 0`; 90 bu/ac; 400¢/bu; seed 2.5 bu/ac; 0.85 stand; N ref 60 lb/ac; flags `stubble_crop`/`storage_sensitive`/`straw_yielding`; all provenance `confidence: low`).
2. Committed thresholds read: `src/farmbench/catalog/data/grain-handling.json` oats profile — test weight 32 lb/bu, ideal harvest 12.5–13%, drying gate 13%, severe moisture 16%, safe storage 12–13%, short-term holding 120–168 h.
3. Bushel routing read: `src/farmbench/catalog/seed-populations.ts#SEED_BUSHEL_CROP` includes `oats → oats`; `seedPopulationForCrop` bridges bu/ac to seed count; no 56/60 lb/bu substitution found at live call sites.
4. Caller chains verified by read: `applyCropWorkOrderCompletion` (scheduler hooks), `advancePestPressure`/`diseaseInfectionPressure` (agronomy/pests), `advanceWeedSeedbank` (agronomy/soil), `rotationPathogenPressure` (crop-quality), `effectiveGradeForLot` (drying; single gate at all outlets), `settledLotPriceCents` (market paths), `buildSettlementTicket` (elevator), `binEntryAllowed` (drying), `postLedgerEntry` (ledger), `computeNav`/`scoreFarmRun` (scoring).
5. Advisory-only helpers identified by absence of production callers: `lodgingLossFactor` (live path `lodgingStressFactor`), `waterStressFactor` (live path `etDeficitYieldFactor` over `WATER_STRESS_KY`).

## Symbols verified in current source

`loadCropCatalog`, `findCropDefinition`, `STORAGE_SENSITIVE_CROP_IDS`, `CROP_IDS`, `seedPopulationForCrop`, `SEED_BUSHEL_CROP`, `buildStartingState`, `plantingWindowsForCrop`, `plantingWindowDeadlines`, `outsideCatalogWindowWarning`, `plantingFrostStandFails`, `isBoundWorkOrder`, `PLANTING_SLOPES`, `plantingDateYieldFactor`, `calibratedPlantingYieldFactor`, `soilTemperatureGate`, `FINAL_PLANTING_DAYS`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`, `crustingEmergenceLossFraction`, `replantTriggered`, `replantEconomics`, `frostKillFactor`, `floweringHeatYieldFactor`, `MULCH_BONUS_CROPS`, `createCropStand`, `gddForDay`, `stageForStandGdd`, `advanceStandDayWithClimate`, `predictedFloweringDayFor`, `WATER_STRESS_KY`, `etDeficitYieldFactor`, `waterStressFactor`, `nitrogenStressFactor`, `diseaseSeverityYieldFactor`, `hailDamageFactor`, `lodgingStressFactor`, `lodgingLossFactor`, `waterStressKyDiagnostics`, `dailyWeather`, `fieldWeatherProfileForField`, `applyCropNutrientUptake`, `cumulativeBetaUptake`, `dailyDenitrificationLossKgHa`, `advanceWeedSeedbank`, `weedStageFromSeedbank`, `mechanicalSeedbankAfter`, `weededRecently`, `compactionUplift`, `applyCropWorkOrderCompletion`, `harvestToInventory`, `combineLossFromSettings`, `rockIngestionOutcome`, `drydownMoisture`, `moistureDiscountCents`, `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `shatterLossFactor`, `lodgingLossFactor`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `grainGradeAfterDrying`, `grainGradeAfterStorageDays`, `rotationPathogenPressure`, `specialtyCropEconomicsBand`, `GRADE_DISCOUNTS`, `estimateDrying`, `safeStorageMoisture`, `mycotoxinRiskIndex`, `aerationEquilibriumMoisturePct`, `grainNightShrinkLoss`, `binEntryAllowed`, `effectiveGradeForLot`, `binMixingSpoilageShare`, `siloHeatingRisk`, `advanceWetHoldingClocks`, `binSpoilageLossBu`, `settledLotPriceCents`, `buildSettlementTicket`, `buildObservation`, `noticeEnablingTool`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`, `TOOL_REGISTRY`, `exportToolSchemas`, `availableToolsForState`, `invokeTool`, `createSchedulerSystem`, `runTick`.

## Year-boundary and replay assertions (source-derived, not probed)

- Day 365/730: no source path deletes failed `oats` stands, compaction, `weedSeedbank`, pathogen pressure, lot moisture/grade (32 lb/bu basis), receivables or liabilities at phase/crop-year rollover.
- A mature unharvested oats stand remains a stand (valued by `growingCropValueCents`) and is never minted into a grain/straw lot or cash by rollover; a terminated nurse crop mints no phantom grain or straw.
- Duplicate scheduler completion, reflection retry and `invokeTool` replay cannot double-post seed bushels, crop effects, spoilage or NAV: completion is keyed by order id, haul uses deterministic `L-<order.id>-ELEV`, snapshots deduplicate `(run_id, tick, state_hash)`, and `uniqueNoticeId` deduplicates notices.
- `assertStateInvariants` runs at Night close, guarding quantity/safe-integer and catalog-reference invariants.

## Seed and ruleset identity

All cited numbers are from catalog JSON or engine constants and are ruleset-independent under `standard`; seeds 1–3 are represented by source reads, not by re-executed runs. `realism_v1` zones/cohorts are not mixed into `standard` claims.

## What remains unverified

- Dispatcher-level success of any plant/spray/harvest/store/sale call chain (no runtime probe authorized).
- Monotonic degradation across an actual multi-season run; derived from per-tick clamps and single-writer stamps in source.
- Economic profitability of any neglected or recovered oats chain; fixed-cost/yield calibration is externally sourced.
- Committed-artifact magnitudes are provisional (`confidence: low`) estimates, not calibrated agronomic truth.
