# Verification — soybean

Re-derived from the current tree on 2026-12-29. Run identity: seed `1` (repeat `2`, `3`), ruleset `standard`, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 (730 for year-boundary), `realism_v1` for pollination/late-autumn seams.

## Non-re-probe statement

- **No runtime probe was run.** No dispatcher, test, lint, typecheck, `lat check`, full check chain or live provider was executed.
- No minimal fixed-seed public-dispatcher probe was authorized by the operator; therefore **all** claims are `source-verified` (read from `src/` and `lat.md/`) or `committed-artifact` (catalog JSON). Nothing here is `runtime-probed`.
- `runtime-probed` evidence count: **0**.

## Source anchors verified present (current tree)

| Anchor group | Symbols verified (file:line) | Evidence |
|---|---|---|
| Catalog | `loadCropCatalog` (`crops.ts:19`), `findCropDefinition` (`crops.ts:236`), `STORAGE_SENSITIVE_CROP_IDS` (`crops.ts:256`, includes soybean), `SPECIALTY_CROP_IDS` (`crops.ts:219`, excludes soybean), `CROP_IDS` (`schemas.ts:44`, includes soybean), `seedPopulationForCrop` (`seed-populations.ts:229`), `grainHandlingCropIdFor` (`drying.ts:429`), `SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts:680`), `identityPreservedSettlementCents` (`specialty-contracts.ts:370`), `specialtyIdentityGates` (`specialty-contracts.ts:1208`), `buildStartingState` (`scenario.ts:522`) | source-verified |
| Window / stand / frost | `plantingWindowsForCrop` (`work-order-planning.ts:190`), `plantingWindowDeadlines` (`work-order-planning.ts:313`), `outsideCatalogWindowWarning` (`work-order-planning.ts:274`), `plantingFrostStandFails` (`work-order-planning.ts:363`), `harvestHorizonDaysForCrop` (`harvest-gates.ts:45`, re-export `registry-work-order-harvest.ts:34`), `requiredHarvestHorizonDays` (`run-config.ts:104`), `FROST_CROP_HARDINESS_C` (`weather.ts:56`, **no soybean**), `FROST_TENDER_CROPS` (`water-rights.ts:1297`), `frostPlantingGate` (`water-rights.ts:1322`), `frostHarvestGate` (`weather.ts:1546`), `isFrostTenderCrop` (`weather.ts:106`) | source-verified |
| Timing curves | `plantingDateYieldFactor` (`175`), `calibratedPlantingYieldFactor` (`402`), `CALIBRATED_PLANTING_WINDOWS` (`309`), `calibratedPlantingCropForCrop` (`387`), `soilTemperatureGate` (`214`), `FINAL_PLANTING_DAYS` (`982`), `finalPlantingCoverage` (`1020`), `FINAL_PLANTING_VOID_FACTOR` (`1033`), `crustingEmergenceLossFraction` (`450`), `replantTriggered` (`559`), `replantEconomics` (`891`), `frostKillFactor` (`251`), `floweringHeatYieldFactor` (`678`), `shatterLossFactor` (`699`), `standingShatterPct` (`727`), `lodgingLossFactor` (`747`, advisory), `contractSettlementMode` (`1102`), `CONTRACT_FALLBACK_FACTOR` (`1111`), `MULCH_BONUS_CROPS` (`1141`, includes soybean), `ipBackedContractFactor` (`1125`) | source-verified |
| Phenology / pollination | `createCropStand` (`phenology.ts:446`), `gddForDay` (`512`), `stageForStandGdd` (`654`), `advanceStandDayWithClimate` (`1263`), `predictedFloweringDayFor` (`22`), `CROP_POLLINATION` (`pollination-crops.ts:25`, soybean `[0.25, 0.25]`), `pollinationSensitivity` (`bees.ts:697`), `beeHazardYieldFactor` (`crop-quality.ts:2262`), `beeHazardYieldFactor` caller `harvestBeeHazardFactor` (`crop-completion-harvest.ts:266`) | source-verified |
| Stress / soil | `WATER_STRESS_KY` (`yield.ts:199`, soybean R3_R5 1.1), `waterStressFactor` (`96`, advisory), `nitrogenStressFactor` (`104`), `hailDamageFactor` (`442`), `diseaseSeverityYieldFactor` (`464`), `waterStressKyDiagnostics` (`agronomy.ts:212`), `weededRecently` (`agronomy.ts:455`), `applyCropNutrientUptake` (`crop-nutrients.ts:189`), `cumulativeBetaUptake` (`nutrient-demand.ts:613`), `dailyDenitrificationLossKgHa` (`soil.ts:911`), `advanceWeedSeedbank` (`soil.ts:1263`), `weedStageFromSeedbank` (`application-constraints.ts:902`), `mechanicalSeedbankAfter` (`application-constraints.ts:1091`), `rotationPathogenPressure` (`crop-quality.ts:1820`), `compactionUplift` (`soil-grading.ts:97`, advisory) | source-verified |
| Harvest / storage | `applyCropWorkOrderCompletion` (`crop-completion.ts:1743`), `applyHarvestCompletion` (`crop-completion-harvest.ts:666`), `harvestToInventory` (`harvest.ts:828`), `combineLossFromSettings` (`harvest.ts:361`), `rockIngestionOutcome` (`harvest.ts:542`), `drydownMoisture` (`harvest.ts:255`), `moistureDiscountCents` (`harvest.ts:306`), `estimateFieldHarvestMoisturePct` (`harvest-moisture.ts:30`), `moistureCoupledHarvestLossPct` (`harvest-moisture.ts:378`), `estimateDrying` (`drying.ts:519`), `safeStorageMoisture` (`drying.ts:414`), `mycotoxinRiskIndex` (`drying.ts:1422`), `aerationEquilibriumMoisturePct` (`drying.ts:1278`), `grainNightShrinkLoss` (`drying.ts:803`), `binEntryAllowed` (`drying.ts:1946`), `binMixingSpoilageShare` (`storage-logistics.ts:1380`), `siloHeatingRisk` (`storage-logistics.ts:1202`), `advanceWetHoldingClocks` (`storage-logistics.ts:959`), `binSpoilageLossBu` (`storage-logistics.ts:1408`), `grainGradeAfterDrying` (`crop-quality.ts:2996`), `grainGradeAfterStorageDays` (`crop-quality.ts:3022`), `specialtyCropEconomicsBand` (`crop-quality.ts:2036`), `GRADE_DISCOUNTS` (`grade-discounts.ts:15`) | source-verified |
| Pests / sale / settlement | `advancePestPressure` (`pests.ts:87`), `diseaseInfectionPressure` (`pests.ts:1002`), `pestSettledValueFactor` (`pests.ts:727`), `settledLotPriceCents` (`market-sale-paths.ts:645`), `cropQualityRefusal` (`crop-quality.ts:2493`), `buildSettlementTicket` (`elevator.ts:884`), `assertLotSaleable` (`elevator.ts:408`), `elevatorMoistureDisposition` (`elevator.ts:346`), `buildObservation` (`observe.ts:5509`), `runTick` (`tick.ts:83`), `postLedgerEntry` (`ledger.ts:150`), `computeNav` (`scoring.ts:1141`), `scoreFarmRun` (`scoring.ts:1408`), `assertStateInvariants` (`invariants.ts:256`), `TOOL_REGISTRY` (`registry.ts:882`), `exportToolSchemas` (`registry.ts:1208`) | source-verified |

## Source-derived window arithmetic (recomputed from constants)

- Crop year day 1 = Mar 1 (non-leap). Catalog soybean window: start May 10 → run day `71`; end Jun 25 → `117`; optimal May 20 → `81`, Jun 5 → `97`; harvest Sep 25 → `209`, Nov 15 → `260`. (Computed as cumulative month lengths; each date inside `1..365`.)
- Calibrated planted window: `optimalStartDay 140` / `optimalEndDay 156` (Jan DOY) = run days `81`–`97`; late tier `157–166` at 0.004/day, then `167+` at 0.012/day; final planting day `166` (Jun 15) → `finalPlantingCoverage('soybean', 166)` `covered`, `167` → `void_uninsured` with factor `0.7`.
- Yield check: at day 167 the calibrated late-tier penalty is 1 day × 0.012, so `calibratedPlantingYieldFactor('soybean', 167)` ≈ `0.988`; by day 190 the penalty is large enough to drive the factor downward but is floored at 0.
- Harvest moisture: grain-handling soybean `elevator_drying_gate_pct 13`, `elevator_severe_moisture_pct 18`, `elevator_shrink_pct_per_moisture_point 3`. A 20% lot is therefore `reject` (`20 > 18`); a 14% lot is `dry` (`13 < 14 ≤ 18`); a 12% lot is `accept`.
- Shatter: at 10% harvest moisture (1 point below 11.0), `soybeanShatterBushelsPerAcre(10) = 0.5 bu/ac`; against a 70 bu/ac stand the factor is `1 − 0.5/70 ≈ 0.993` (bounded above the 0.5 floor).
- N credit: `40 lb/ac × 1.12085 = 44.834 kg/ha` total N, split to `22.417 kg/ha` nitrate and `22.417 kg/ha` ammonium so `nitrogenKgHa = nitrate + ammonium` holds.
- Rotation: `ROTATION_INTERVAL_YEARS.soybean = 1` → `rotationPathogenPressure([soybean], 'soybean') = min(1, 1/2 + 0.12) = 0.62`; `refinedRotationQualityFactor` then multiplies `1 − 0.08 × 0.62 = 0.9504`. The +2% predecessor credit applies only to a successor whose previous history crop is soybean/alfalfa/cover_mix and which is not canola.

## Replay / idempotency assertions (source-derived)

1. **Harvest replay:** `applyHarvestCompletion` throws `TypeError` when `field.cropStand?.cropId !== crop.id`; the stand is removed on the first completion, so a replay cannot create a second lot or second N credit.
2. **Legume credit once:** `legumeCreditLbAc` is computed inside the completion and banked into `field.soil`; there is no second writer. Consecutive soybean returns 0 because `fieldHistory.at(-1)?.cropId === 'soybean'`.
3. **Drying once:** `dryerBatchOnceKey` and `dryerBatchFeeOnceKey` key the batch and fee; a repeated call is a no-op.
4. **Sale once:** `settledLotPriceCents` + `buildSettlementTicket` consume the lot quantity; a second sale cannot exceed remaining quantity; caller price/basis/premium are echoed in `ignoredArgs`.
5. **Seed once:** seed is decremented in `applyPlantCompletion` and the expense is keyed by the order id.
6. **Dispatcher idempotency:** `invokeTool` keys calls by `callId` + content hash of tool/args/phase/round (`dispatcher.ts`).

## Year-boundary assertions (source-derived, day 365 and 730)

- `advanceFieldCrop` at day 365 Night calls `writeCarryOverFieldMarker(field, stand.cropId, yearIndex)` (`crop-completion.ts:1937`). For soybean this is a no-op (F2): no history row and no eventual carry-over haircut.
- Harvested soybean history row survives: `withFieldHistory` keys by `yearIndex` and slices the last 4 entries; `assertHistoryAndGradedLots` rejects length >4, duplicate or out-of-order years, or invalid yields (`invariants-extra.ts:2629`).
- Soil N, weed seedbank, compaction, lot moisture/grade and receivables are field/inventory/ledger state and are not reset by `yearIndex++`.
- **No phantom credit:** an unharvested soybean stand never becomes inventory and never banks the 40 lb/ac credit because harvest is the only writer of both.
- **No phantom lot:** `harvestToInventory` is called only from harvest completion.

## Explicit non-re-probed items

- Frost gate reachability was derived from the source table and caller chain; no `plant_field` call was executed.
- Storage/spoilage/shrink timing was derived from `drying.ts`/`storage-logistics.ts`; no Night sequence was executed.
- Pricing/refusal was derived from `settledLotPriceCents`/`assertLotSaleable`/`specialtyIdentityGates`; no sale call was executed.
- NAV/scoring was derived from `computeNav`/`scoreFarmRun`; no run was scored.
- Year-boundary state was derived from `withFieldHistory`/`advanceFieldCrop`; no 730-day run was executed.

## Files in this report

- README.md, gate-01..gate-10, causal-chain-matrix.md, findings-and-fixes.md, verification.md
- Evidence classes used: `source-verified`, `committed-artifact`; `runtime-probed` none; `historical` only for SB-01..SB-07 in findings-and-fixes.md.
