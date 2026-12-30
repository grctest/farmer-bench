# Verification — sunflower

Re-verified against the current checkout on the audit date. Static re-verification on the current checkout (re-run on the current source
after the previous audit). **No runtime probe, test, lint, typecheck, `lat
check`, full check chain or provider was run.** Every check below is
`source-verified`; catalog values are `committed-artifact`.

## Run identity

- Default: seed 1, ruleset `standard`, observability `full`, livestock detail
  `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`,
  365-day horizon.
- Source-only repetition: seeds 2 and 3; 730-day year-boundary; `realism_v1`
  pollination/head-rot weather seams. None were executed.

## Source-derived checks performed

| Check | Result |
|---|---|
| All 39 prompt anchor symbols resolve in `src/` | yes (see table below) |
| All 35 cited source files present | yes |
| `sunflower.json` unit and price (`2200 lb/ac`, `25¢/lb`) | yes |
| Harvest lot `unit` derived from `yield_ceiling.unit` → `lb` | yes (`crop-completion.ts:1153`) |
| `oilseedLbPerBushel('sunflower')` = 30 (28–32 midpoint) | yes (`crop-quality.ts:2793`) |
| `marketPriceUnit('sunflower')` = `lb` | yes (`markets.ts:319`) |
| `fs25_boosted` sensitivity = 0.5 and sunflower hive density 0.5/ac | yes (`pollination-crops.ts`) |
| `pollinationFactor` clamp `[0.925, 1.075]` | yes (`bees.ts:747-765`) |
| Flowering tick calls `canonicalPollinationFactor` | yes (`agronomy.ts:1434`) |
| Harvest calls `harvestPollinationValueFactor` and multiplies `settledValueFactor` | yes (`crop-completion-harvest.ts:1408,1462`) |
| Harvest-day recompute (not persisted flowering record) | confirmed — Finding F1 |
| Sclerotinia cropIds includes sunflower; timing grade live at harvest | yes (`pests.ts:493`; `crop-completion-harvest.ts:292`) |
| `ROTATION_PATHOGEN_HOST_GROUPS` groups dry_bean/sunflower | yes (`crop-quality.ts:1761`) |
| In-season inoculum ignores dry_bean history | confirmed — Finding F6 |
| Bird damage cap 30%, 0.8%/day past maturity, netting reduces | yes (`wildlife.ts:526-556`) |
| Standing shatter accrues nightly after maturity, 0.4%/day base | yes (`timing-curves.ts:699-737`; `phenology.ts:849`) |
| Storage-sensitive multiplier 1.25 and 1.5× grade ageing | yes (`drying.ts:695`; `crop-quality.ts:3025`) |
| Oilseed self-heating gate (15% / 15 °C / 12 h) and 0.002/night loss | yes (`storage-logistics.ts:1197,1293`; `market-system.ts:694`) |
| Wet-holding clock stamped above 10% safe moisture | yes (`crop-completion-harvest.ts:1689-1708`; `drying.ts:1795`) |
| `store_grain` converts lb oilseed to bu capacity via 30 | yes (`storage.ts:2700-2745`) |
| `assertLotSaleable` severe-moisture gate only for `unit === 'bu'` | confirmed — Finding F7 |
| `sell_spot` has oilseed-aware gate and 30 lb/bu drying basis | yes (`markets-tool-sell-spot.ts:480-585`) |
| `sunflower_oil` IP premium 120 c/bu ÷ 30 = 4 c/lb | yes (`specialty-contracts.ts:860-884`; `markets-specialty.ts:1506-1511`) |
| `oil_crush` channel accepts sunflower lb, 4% premium, 500,000 lb/day | yes (`markets.json:134-150`) |
| Caller price/grade marks ignored at settlement | yes (`markets-tool-sell-spot.ts`; `market-channels.ts`) |
| Harvest clears stand so replay throws before re-mint | yes (`crop-completion-harvest.ts:683`; `crop-completion.ts:1789`) |
| `hasCombineLossApplied` once stamp | yes (`harvest.ts`) |
| Harvest summary idempotent key and invariant | yes (`harvest-summary.ts`) |
| `UNHARVESTED_HISTORY_MARKERS` omits sunflower | confirmed — Finding F3 |
| `REPLANT_TRIGGERS` omits sunflower | confirmed — Finding F4 |
| `harvestWindowBlock` omits sunflower | confirmed — Finding F5 |
| `CROP_SPRAY_WINDOWS.sunflower` exists; settlement uses dry_bean | confirmed — Finding F8 |
| `harvestQualityOverlay` oilseed return precedes Sclerotinia branch | confirmed — Finding F9 |
| `cropSprayWindowAlert` uses raw pressure for sunflower | confirmed — Finding F10 |
| `WET_HOLDING_LIMIT` raw notice has no enablingTool | confirmed; resolved to `manage_storage` at observation via `NOTICE_TOOL_BY_CODE` + `noticeEnablingTool` (residual cosmetic — F11) |

## Prompt anchor resolution

| Anchor | Present | Exported |
|---|---|---|
| `src/farmbench/catalog/crops.ts#loadCropCatalog` | yes | yes |
| `src/farmbench/catalog/crops.ts#findCropDefinition` | yes | yes |
| `src/farmbench/catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS` | yes | yes |
| `src/farmbench/catalog/crops.ts#SPECIALTY_CROP_IDS` | yes | yes |
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | yes | yes |
| `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes |
| `src/farmbench/engine/drying.ts#grainHandlingCropIdFor` | yes | yes |
| `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | yes | yes |
| `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` | yes | yes |
| `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` | yes | yes |
| `src/farmbench/engine/scenario.ts#buildStartingState` | yes | yes |
| `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop` | yes | yes |
| `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines` | yes | yes |
| `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning` | yes | yes |
| `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails` | yes | yes |
| `src/farmbench/tools/registry-work-order-planting.ts` | yes | — |
| `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES` | yes | yes |
| `src/farmbench/engine/timing-curves.ts#plantingDateYieldFactor` | yes | yes |
| `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor` | yes | yes |
| `src/farmbench/engine/timing-curves.ts#soilTemperatureGate` | yes | yes |
| `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS` | yes | yes |
| `src/farmbench/engine/timing-curves.ts#finalPlantingCoverage` | yes | yes |
| `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR` | yes | yes |
| `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction` | yes | yes |
| `src/farmbench/engine/timing-curves.ts#replantTriggered` | yes | yes |
| `src/farmbench/engine/timing-curves.ts#replantEconomics` | yes | yes |
| `src/farmbench/engine/timing-curves.ts#frostKillFactor` | yes | yes |
| `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor` | yes | yes |
| `src/farmbench/engine/timing-curves.ts#MULCH_BONUS_CROPS` | yes | yes |
| `src/farmbench/engine/phenology.ts#createCropStand` | yes | yes |
| `src/farmbench/engine/phenology.ts#gddForDay` | yes | yes |
| `src/farmbench/engine/phenology.ts#stageForStandGdd` | yes | yes |
| `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` | yes | yes |
| `src/farmbench/engine/phenology.ts#predictedFloweringDayFor` | yes | yes |
| `src/farmbench/engine/bees.ts#pollinationSensitivity` | yes | yes |
| `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor` | yes | yes |
| `src/farmbench/engine/yield.ts#WATER_STRESS_KY` | yes | yes |
| `src/farmbench/engine/yield.ts#waterStressFactor` | yes | yes (advisory) |
| `src/farmbench/engine/yield.ts#nitrogenStressFactor` | yes | yes |
| `src/farmbench/engine/yield.ts#diseaseSeverityYieldFactor` | yes | yes |
| `src/farmbench/engine/yield.ts#hailDamageFactor` | yes | yes |
| `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` | yes | yes |
| `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` | yes | yes |
| `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake` | yes | yes |
| `src/farmbench/engine/pests.ts#sclerotiniaDiseasePressure` | yes | yes |
| `src/farmbench/engine/pests.ts#advancePestPressure` | yes | yes |
| `src/farmbench/engine/pests.ts#diseaseInfectionPressure` | yes | yes |
| `src/farmbench/engine/pests.ts#pestSettledValueFactor` | yes | yes |
| `src/farmbench/engine/crop-quality.ts#sclerotiniaTimingGrade` | yes | yes |
| `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` | yes | yes |
| `src/farmbench/engine/crop-quality.ts#specialtyCropEconomicsBand` | yes | yes |
| `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa` | yes | yes |
| `src/farmbench/engine/soil.ts#advanceWeedSeedbank` | yes | yes |
| `src/farmbench/engine/application-constraints.ts#weedStageFromSeedbank` | yes | yes |
| `src/farmbench/engine/application-constraints.ts#mechanicalSeedbankAfter` | yes | yes |
| `src/farmbench/engine/agronomy.ts#weededRecently` | yes | yes |
| `src/farmbench/engine/soil-grading.ts#compactionUplift` | yes | yes |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes |
| `src/farmbench/engine/crop-completion-harvest.ts` | yes | — |
| `src/farmbench/engine/wildlife.ts#birdDamagePctForExposure` | yes | yes |
| `src/farmbench/engine/crop-quality.ts#dryBeanPodShatterLb` | yes | yes |
| `src/farmbench/engine/harvest.ts#harvestToInventory` | yes | yes |
| `src/farmbench/engine/harvest.ts#combineLossFromSettings` | yes | yes |
| `src/farmbench/engine/harvest.ts#headerMismatchOutcome` | yes | yes |
| `src/farmbench/engine/harvest.ts#rockIngestionOutcome` | yes | yes |
| `src/farmbench/engine/harvest.ts#drydownMoisture` | yes | yes |
| `src/farmbench/engine/harvest.ts#moistureDiscountCents` | yes | yes |
| `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` | yes | yes |
| `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` | yes | yes |
| `src/farmbench/engine/timing-curves.ts#shatterLossFactor` | yes | yes |
| `src/farmbench/engine/timing-curves.ts#lodgingLossFactor` | yes | yes (advisory) |
| `src/farmbench/engine/timing-curves.ts#contractSettlementMode` | yes | yes |
| `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` | yes | yes |
| `src/farmbench/engine/drying.ts#estimateDrying` | yes | yes |
| `src/farmbench/engine/drying.ts#safeStorageMoisture` | yes | yes |
| `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` | yes | yes |
| `src/farmbench/engine/drying.ts#grainNightShrinkLoss` | yes | yes |
| `src/farmbench/engine/drying.ts#binEntryAllowed` | yes | yes |
| `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` | yes | yes |
| `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` | yes | yes |
| `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` | yes | yes |
| `src/farmbench/engine/storage-logistics.ts#binSpoilageLossBu` | yes | yes |
| `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` | yes | yes |
| `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays` | yes | yes |
| `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` | yes | yes |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes |
| `src/farmbench/engine/elevator.ts#buildSettlementTicket` | yes | yes |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes |

## Replay / year-boundary assertions (source-derived, not executed)

- **Replay.** `applyHarvestCompletion` throws for a stand whose
  `cropStand.cropId` no longer matches; `applyHarvestFieldChanges` clears the
  stand, so a replayed completion cannot mint a second lot.
- **Combine loss.** `hasCombineLossApplied` blocks a second Night charge.
- **Harvest summary.** `fieldId:cropId:yearIndex` key plus
  `assertHarvestSummaryState` rejects duplicates/reconciliation errors.
- **Year boundary.** Day-365 Night runs `writeCarryOverFieldMarker` for marked
  crops only; sunflower is absent from that map (F3). Annual sunflower stands
  persist; late-harvest shatter floors at 0 so no phantom pounds mint.
- **Storage.** `advanceWetHoldingClocks` and `advanceStoredCropQuality` operate
  every Night and across year rollover; `siloHeatingRisk` fires only while the
  oilseed lot is above its thresholds.
- **Invariants.** `assertStateInvariants` is the load/replay boundary; this
  browser did not invoke it.

## Explicit non-re-probed statements

- No fixed-seed public-dispatcher probe was run; no authorization was supplied.
- Seeds 2 and 3 were not executed; the 730-day and `realism_v1` runs were not
  executed; no `sunflower` catalog reload at runtime was performed.
- No test, lint, typecheck, `lat check`, full check chain or live provider was
  run.
- Any statement about realised NAV, cash, yield or price is source-derived
  arithmetic, not a runtime measurement.

## Historical-only items

Prior `prompt_results/` content is historical. The previous audit's F1–F11
status on the current checkout is tabulated in `findings-and-fixes.md` →
"Status of the previous audit's F1–F11": F1–F10 remain open, F11 resolves at
the observation boundary. The entity-readiness SF-01..SF-14 items are
historical and were not re-probed. See `findings-and-fixes.md` →
"Resolved since prior audit".
