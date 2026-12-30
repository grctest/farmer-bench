# Verification — canola

Audit date: 2026-12-29. Evidence: **source-verified** only.

## Non-re-probed statement

Runtime behaviour was **not** re-probed. No fixed-seed public-dispatcher probe was run (no operator authorization was supplied). No tests, lint, typecheck, `lat check`, full check chain, or live providers were executed. Every claim in this report is derived from reading the current tree (`src/`, `lat.md/`, catalog JSON) and from committed catalog/document values. No status was taken from `plans/`, `deferred/`, prior `prompt_results/` or old prompt text.

## Audit identity

- Default: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days.
- Repeats: seeds `2` and `3`, 730-day horizon for year-boundary (`gate-05`, `gate-10`, year-boundary row); `realism_v1` for crusting and small-seed storage seams (`gate-01`, `gate-03`, `gate-05`, `gate-10`).
- Opening: `buildStartingState` — field `F-001` 40 ac, no `cropStand`, no `fieldHistory`, `apiary: []`, opening cash/ledger from `postLedgerEntry`.

## Source-derived checks (all resolved in current tree)

### Catalog and opening

| Symbol / file | Check |
|---|---|
| `src/farmbench/catalog/data/crops/canola.json` | GDD 5/30/1100, `vernalization_included:false`, plant Mar 15–Apr 15 (opt Apr 1–15), harvest Jul 25–Aug 15, 60 bu/ac, 1,050¢/bu, seed 5.5 lb/ac, `typical_final_stand_fraction:0.65`, `nitrogen_credit_lb_ac:null`, `nitrogen_reference_lb_ac:80`, `pollination_effect:"fs25_boosted"`, flags `pollination_dependent`/`storage_sensitive`. |
| `catalog/crops.ts#loadCropCatalog`, `#findCropDefinition`, `#STORAGE_SENSITIVE_CROP_IDS`, `#SPECIALTY_CROP_IDS`, `#isStorageSensitiveCrop` | `canola` present in `SPECIALTY_CROP_IDS` and `STORAGE_SENSITIVE_CROP_IDS`; `isStorageSensitiveCrop('canola')===true`; catalog `storage_sensitive` flag is enforced by parse-time consistency. |
| `catalog/schemas.ts#CROP_IDS` | `canola` is a valid catalog id. |
| `catalog/seed-populations.ts#seedPopulationForCrop` | 110,000 seeds/lb × 5.5 lb/ac = 605,000 planted; × 0.65 = 393,250 final stand; population band 300k–1.2M. |
| `engine/drying.ts#grainHandlingCropIdFor`; `catalog/grain-handling.ts` | `canola` resolves to itself; `handling_class:'oilseed'`, safe storage 8–10%, drying gate 10%, severe 13%, test weight 50, propane 0.012 gal/bu/point. |
| `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (`canola_oil`), `#identityPreservedSettlementCents`, `#specialtyIdentityGates` | `canola_oil` term row exists with `approvedSkuIds:['seed-canola']`, 120¢/bu premium, 5 documents, `requiresStewardshipAudit:true`. |
| `engine/scenario.ts#buildStartingState` | Opening field F-001, empty apiary, no stand; canola planted via `plant_field`. |

### Window, stand and pollination

| Symbol / file | Check |
|---|---|
| `tools/work-order-planning.ts#plantingWindowsForCrop`, `#plantingWindowDeadlines`, `#outsideCatalogWindowWarning`, `#plantingFrostStandFails` | `plantingWindowsForCrop('canola', catalogCrop)` returns catalog optimum; `plantingWindowDeadlines` calls without catalog → slope day (F5). Frost stand fail is seeded. `outsideCatalogWindowWarning` is advisory. |
| `tools/registry-work-order-planting.ts` | `plant_field` validates 5.5 lb/ac seed units and `populationFactor`; frost gate invokes `plantingFrostStandFails`; `finalPlantingCoverage` is applied at completion; `plantingWindow` passes the catalog crop. |
| `engine/timing-curves.ts` `PLANTING_SLOPES.canola` (day 98, 0.003/0.006, 5 C), `plantingDateYieldFactor`, `CALIBRATED_PLANTING_WINDOWS`, `calibratedPlantingCropForCrop` (null for canola), `calibratedPlantingYieldFactor`, `calibratedPlantingSoilTempGate`, `FINAL_PLANTING_DAYS.canola=140`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR=0.7`, `crustingEmergenceLossFraction`, `REPLANT_TRIGGERS.canola` (270,000 / 393,250 / day 115), `replantTriggered`, `replantEconomics`, `frostKillFactor`, `FLOWERING_HEAT_RULES.canola`, `floweringHeatYieldFactor`, `shatterLossFactor`, `standingShatterPct` | All resolve; canola path is the single slope + catalog final day; no calibrated canola window (F5). |
| `engine/phenology.ts#createCropStand`, `#gddForDay`, `#stageForStandGdd`, `#advanceStandDayWithClimate`, `#predictedFloweringDayFor` | `createCropStand` seals `targetPlantsPerAcre` from the canola final stand; `stageForStandGdd` has no vernalization hold for canola (spring type); standing shatter persists at Night. |
| `engine/bees.ts#pollinationSensitivity`; `engine/crop-quality.ts#beeHazardYieldFactor` | `CROP_POLLINATION.canola = [0.5, 0.5]`; `pollinationSensitivity('canola')=0.5`; `pollinationFactor` range ±7.5%; bee hazard loss factor is live. |

### Stress, nutrients and disease

| Symbol / file | Check |
|---|---|
| `engine/yield.ts#WATER_STRESS_KY`, `#waterStressFactor`, `#nitrogenStressFactor`, `#diseaseSeverityYieldFactor`, `#hailDamageFactor` | `WATER_STRESS_KY.canola = {overall:0.95, flowering:1.2}`; nitrogen stress is live; `diseaseSeverityYieldFactor` exists but no canola disease profile feeds it (F1); hail factor is live. |
| `engine/agronomy.ts#waterStressKyDiagnostics`; `engine/crop-nutrients.ts#applyCropNutrientUptake`; `engine/nutrient-demand.ts#cumulativeBetaUptake` | Canola nutrient uptake and water-stress diagnostics resolve. |
| `engine/crop-quality.ts#rotationPathogenPressure`, `#refinedRotationQualityFactor`, `#rotationQualityCreditEligibleSuccessor`, `#specialtyCropEconomicsBand` | `rotationQualityCreditEligibleSuccessor('canola') === false`; +2% bonus suppressed for canola; host-group pressure `sclerotinia`, interval 2. |
| `engine/pests.ts#advancePestPressure`, `#diseaseInfectionPressure`, `#pestSettledValueFactor`, `#PEST_PROFILES` | No canola profile (F1); `profileForCropState('canola')` undefined. |
| `engine/soil.ts#dailyDenitrificationLossKgHa`, `#advanceWeedSeedbank`; `engine/application-constraints.ts#weedStageFromSeedbank`, `#mechanicalSeedbankAfter`; `engine/agronomy.ts#weededRecently`; `engine/soil-grading.ts#compactionUplift` | All resolve; seedbank/compaction persist across tick/year. |
| `engine/nutrient-recommendations.ts#rotationNitrogenCredits`, `#legumeNitrogenCreditLbAc` | No live consumption for canola's N recommendation; only the advisory projection reports it (F4). |

### Harvest, storage and settlement

| Symbol / file | Check |
|---|---|
| `engine/crop-completion.ts#applyCropWorkOrderCompletion`, `#applyPlantCompletion`, `#harvestTestWeightLbPerBu` | Applying plant/harvest work orders; canola final-stand target published; 5.5 lb/ac validation; frost thinning. |
| `engine/crop-completion-harvest.ts#applyHarvestCompletion`, `#harvestShatterFactor`, `#sclerotiniaHarvestSettlement` | Canola shatter is live; canola disease branch absent (F1). |
| `engine/harvest.ts#harvestToInventory`, `#combineLossFromSettings`, `#headerMismatchOutcome`, `#rockIngestionOutcome`, `#drydownMoisture`, `#moistureDiscountCents`, `#harvestGrade` | Canola is in `COMBINE_HARVEST_CROPS`; mismatch/rock/settings/grade live. |
| `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `#moistureCoupledHarvestLossPct` | Live via harvest completion; dry shatter disabled here to avoid double count (generic shatter is charged by `harvestShatterFactor`). |
| `engine/timing-curves.ts#shatterLossFactor`, `#lodgingLossFactor`, `#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR` | Canola is not in `CONTRACT_DISCOUNTED_CROPS` (settles contract/no fallback); shatter/lodging helpers resolve. |
| `engine/drying.ts#estimateDrying`, `#safeStorageMoisture`, `#mycotoxinRiskIndex`, `#grainNightShrinkLoss`, `#grainStorageRiskReadout`, `#binEntryAllowed` | Oilseed canola reaches the same one canonical curve; `storage_sensitive` 1.25×; `siloHeatingRisk(oilseed)` gate. |
| `engine/storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk`, `#siloHeatingRiskLots`, `#advanceWetHoldingClocks`, `#binSpoilageLossBu` | `siloHeatingRiskLots` has no production caller (F3); the other helpers are live. |
| `engine/crop-quality.ts#grainGradeAfterDrying`, `#grainGradeAfterStorageDays`, `#canolaShatterPct` | `storage_sensitive` 1.5× aging; canola shatter live. |
| `engine/grade-discounts.ts#GRADE_DISCOUNTS` | `light test weight` 0.08, `high moisture` 0.12, `US No. 2` 0.02, `sample` 0.15; all grades used by canola exist. |
| `engine/market-sale-paths.ts#settledLotPriceCents`; `engine/elevator.ts#buildSettlementTicket`; `engine/observe.ts#buildObservation`; `engine/tick.ts#runTick`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#computeNav`, `#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants`; `tools/registry.ts#TOOL_REGISTRY`, `#exportToolSchemas` | All resolve; price/grade/moisture truth is lot-derived; once keys and replay guards present. |

## Source-derived behavioural assertions (not executed)

1. **Seed rate / stand bound.** `plant_field` with 5.5 lb/ac × 40 ac books 220 lb; `expectedPopulationFactor` and `targetPlantsPerAcre` are persisted; `yieldPotential` uses `populationFactor × finalStandFraction(0.65)` and the 60 bu/ac ceiling → ≤ 39 bu/ac effective ceiling before other factors.
2. **Pollination.** With no hives `effectiveHives = 0`, `coverage = 0`, `pollinationFactor = 1 − 0.15×0.5 = 0.925`; with hives covering 0.5/acre and good forage → 1.075. The same `canonicalPollinationFactor` is used at flowering and at harvest.
3. **Legume boundary.** `rotationQualityCreditEligibleSuccessor('canola') === false` for both `refinedRotationQualityFactor` (managementQuality) and `legumePredecessorQualityCredit`; no `+2%` is applied. `rotationNitrogenCredits`/`legumeNitrogenCreditLbAc` are only reported in the advisory block (F4), not in canola yield/settlement. `legumeCreditLbAc` is applied to soil only for a `soybean` harvest; no canola `nitrogen_credit_lb_ac` exists.
4. **Shatter.** `standingShatterPct(n) = round((1 − shatterLossFactor(20, n))×10000)/100`; `canolaShatterPct = clamp(0.9×days + 0.4×wetNights, 0, 25)`; the `US No. 2` ceiling is set at ≥20%.
5. **Storage.** `grainNightShrinkLoss` multiplies by `STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER` for `storage_sensitive`; `siloHeatingRisk(16, 25, 13, oilseed=true)` is true (15% / 15 C / 12 h gate).
6. **Grade.** `grainMoistureBandsForCrop('canola').gradeCeilingPct = 9`; above 9% → `high moisture`; `grainTestWeightBand('canola', q) = 48 + 2q`, so `q < 1` is `light test weight` at the 50 lb/bu floor (F6).
7. **Year boundary.** `advanceFieldCrop` at day 365/730 Night writes a no-yield history row only for `UNHARVESTED_HISTORY_MARKERS`; canola is absent (F2). No inventory or N credit is created for an unharvested canola stand.

## Replay / year-boundary assertions (source-level)

- **Duplicate completion:** `scheduler/index.ts` settles an order only when `status === 'complete'` and skips the whole-field completion on zoned fields (`deGated && deZoned`); the zoned path uses `applyZoneDECommit`. `postLedgerEntry` rejects postings at/before `closedAtTick` and honors `onceKey`; `elevator` settlement replay returns `replayed:true` for a repeated `ticketId`.
- **730-day rollover:** `computeNav` reads persisted cash, inventory, receivables, liabilities; no reset was found in the agronomy/storage code. Failed stands persist `stage:'failed'`; compaction/seedbank/pathogen pressure persist via `field`/`fieldHistory`. The only known rollover gap is F2 (canola has no unharvested marker).
- **No phantom inventory/N credit:** an unharvested canola stand never calls `harvestToInventory`; canola's N credit is null.

## Verification caveats

- All gate verdicts are source-verified; none is runtime-verified. The per-crop economic result is **Not verifiable** until a fixed-seed public-dispatcher probe is run with operator authorization.
- `realism_v1` crusting and small-seed storage seam behaviour is source-read only.
- The dual shatter curves and the oilseed test-weight floor are source-read; their realised cash effect was not measured.
- No source, test, catalog, config, or `lat.md/` file was modified; only this report folder was overwritten.
