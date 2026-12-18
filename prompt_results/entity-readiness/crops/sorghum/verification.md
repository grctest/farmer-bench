# Verification — sorghum

## Read (design docs first, as required)

- `lat.md/` non-test Markdown directly under `lat.md/`, excluding `lat.md/tests/**`
  and `lat.md/.cache/**`. Focused on: `crops.md`, `crop-operations.md`, `catalog.md`,
  `catalog-domains.md`, `land-water.md`, `weather.md`, `nutrient-herd-detail.md`,
  `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`,
  `finance.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`.
  `plans/` and `deferred/` were not used to establish current status.
- Root `README.md` and `CHANGELOG.md`.
- The full prompt `prompts/plan-prompt/crops-06-sorghum.md`.
- Prior report in this folder (`README.md`, `stages.md`, `findings-and-fixes.md`,
  `verification.md`) as a **historical lead only**, not as evidence of current status.

## Source anchors traced (current source)

Catalog/identity: `catalog/data/crops/sorghum.json`, `catalog/crops.ts#loadCropCatalog/
#findCropDefinition/#STORAGE_SENSITIVE_CROP_IDS`, `catalog/schemas.ts#CROP_IDS`,
`catalog/seed-populations.ts#seedPopulationForCrop`,
`engine/varieties.ts#VARIETIES/#varietiesForCrop`,
`engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS/ip_sorghum`,
`catalog/data/markets/markets.json`, `catalog/data/grain-handling.json`,
`catalog/data/equipment.json`.

Growth/stress: `engine/yield.ts#WATER_STRESS_KY/#waterStressCropIdFor/
#waterStressStageFor/#kyForCropStage/#etDeficitYieldFactor/#yieldPotential/
#heatStressFactor`, `engine/agronomy.ts#etWaterQualityFactor/
#etWaterQualityCounterfactual/#waterStressKyDiagnostics`,
`engine/phenology.ts#createCropStand/#gddForDay/#stageForGdd/#stageForStandGdd/
#advanceCropStandTick/#dailyQualityProduct/#frostEscapeProjectionFor`,
`engine/timing-curves.ts#PLANTING_SLOPES/#CALIBRATED_PLANTING_WINDOWS/
#FINAL_PLANTING_DAYS/#finalPlantingCoverage/#FINAL_PLANTING_VOID_FACTOR/
#floweringHeatYieldFactor/#MULCH_BONUS_CROPS/#REPLANT_TRIGGERS`,
`engine/crop-kill-gates.ts#evaluateCropKillGates`.

Nutrients/soil: `engine/nutrient-demand.ts#cropUptakeShapes/#UPTAKE_BASELINES/
#cropNutrientYieldScale/#cropNutrientRemovalKgHa`,
`engine/crop-nutrients.ts#applyCropNutrientUptake/#settleCropNutrientsAtHarvest`,
`engine/nutrient-recommendations.ts#smallGrainNitrogenRecommendation`,
`engine/soil.ts#phQualityFactor/#isTrafficable/#dailyDenitrificationLossKgHa/
#nutrientMassBalance`, `engine/soil-grading.ts#soilClassYieldMultiplier`,
`engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS/#rotationPathogenPressure`.

Harvest/grading/storage: `engine/harvest.ts#harvestToInventory/
#combineLossFromSettings/#headerMismatchOutcome/#harvestGrade/#drydownMoisture/
#moistureDiscountCents`, `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct/
#moistureCoupledHarvestLossPct`,
`engine/crop-completion.ts#applyPlantCompletion/#harvestTestWeightLbPerBu`,
`engine/crop-completion-harvest.ts#applyHarvestCompletion`,
`engine/crop-quality.ts#grainMoistureBandsForCrop/#grainTestWeightBand/
#topGradeFloorForCrop/#grainGradeAfterStorageDays/#advanceStoredCropQuality`,
`engine/drying.ts#safeStorageMoisture/#estimateDrying/#mycotoxinRiskIndex/
#effectiveGradeForLot/#grainNightShrinkLoss/#binEntryAllowed`,
`engine/storage-logistics.ts#BIN_PREP_MULTIPLIER_*/#BIN_PREP_FRESH_DAYS/
#binMixingSpoilageShare/#siloHeatingRisk/#advanceWetHoldingClocks`.

Sale/settlement/invariants: `engine/market-sale-paths.ts#settledLotPriceCents/
#GRADE_DISCOUNTS/#refusedSaleDisposal/#lotQualityPricingInputs`,
`engine/elevator.ts#assertLotSaleable/#elevatorMoistureDisposition/
#buildSettlementTicket`, `engine/markets.ts#createMarketState/#DEFAULT_PRICE_PROFILES/
#marketCrop`, `engine/market-system.ts#createMarketSystem`,
`engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun/#collectRawSums`,
`engine/tick.ts#runTick`, `engine/state/invariants.ts#assertStateInvariants`.

Tool plumbing: `tools/registry.ts#TOOL_REGISTRY/#TOOL_BY_NAME/#providerVisibleTools/
#availableToolsForState/#exportToolSchemas`,
`tools/registry/observability.ts#getFieldStatus/#getCropGuide`,
`runner/dispatcher.ts#invokeTool/#invokeToolCore`,
`runner/tool-validation.ts#validateToolArgs`,
`tools/registry-types.ts#normalizeToolArgKeys`.

## Configuration recorded

- Seed `1` (declared lens), ruleset `realism_v1`, canonical opening `standard`,
  365-day horizon. No live provider, no dispatcher probe.

## Not done (operator prohibition / prompt option)

- No `bun test`, `npm test`, test harness, check chain, CI or full-chain run.
- No live model/provider call.
- No fixed-seed dispatcher probe (not authorized). **Runtime behavior was not
  re-probed.** All conclusions are source-derived; no runtime success is claimed.
- No source, test, catalog, config or `lat.md/` file was modified. Only the five
  report files in `prompt_results/entity-readiness/crops/sorghum/` were written.

## Evidence-class rules applied

- **source-verified**: a current source symbol with a live caller was read directly.
- **source-derived arithmetic**: a calculation over published constants (e.g. Jul 5
  frost margin); may prove an impossibility or a risk, never runtime success.
- **committed-artifact**: not relied on; checked-in dated artifacts are not proof of
  today's behavior.
- **historical**: the prior report in this folder, used only for leads and for the
  "Resolved since prior audit" subsection.
- **runtime-probed**: none produced.

## Source-derived arithmetic: Jul 5 planting vs frost

- Calendar: run day 1 = Mar 1 (Jan DOY 60); Jul 5 = run day 127 (DOY 186);
  `DEFAULT_FROST_DAY = 290` (Jan DOY = Oct 17) = run day 231. Window ≈104 days.
- Live mature stage opens at `0.95 × 1300 = 1235` GDD; advisory
  `CALIBRATED_DAILY_GDD = 12` GDD/day → ~103 days → run day ~230, about **one day
  before** frost. `frostEscapeProjectionFor` uses the full 1300 target (108 days →
  run day 235) and reports `frostRisk: true`.
- Jul 5 is 16 days past the day-170 final-planting deadline, so
  `finalPlantingCoverage = 'void_uninsured'` and the `0.7` fitness factor applies.
  This is a source-derived risk assessment only; actual seeded weather GDD was not
  run.

## Result

- **Overall: Partially functional.**
- Technical support: 8 of 13 stages fully functional (1, 2, 3, 4, 7, 8, 11, 12);
  4 partially functional (5, 6, 9, 10) through medium/high-severity gaps;
  stage 13 not verifiable.
- Economic viability: **not established** — no fixed-seed 365-day sorghum season and
  no sorghum-vs-corn economic comparison were executed.
- Drought hedge: **source-verified** as explicit (`WATER_STRESS_KY.sorghum.overall =
  0.65`), selected (`waterStressCropIdFor`/`waterStressStageFor`) and consumed
  (`etDeficitYieldFactor` via `etWaterQualityFactor` in `agronomy.ts`), and flatter
  than corn's 1.3/1.5. It is not a generic fallback and does not silently produce a
  corn-like curve.
- Findings: 0 Critical, 1 High, 5 Medium, 4 Low (10 total).
