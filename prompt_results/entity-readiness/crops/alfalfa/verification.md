# Verification

Re-derived on 2026-12-29 from the current `src/` and `lat.md/` tree under the
`prompts/plan-prompt/crops-14-alfalfa.md` contract. Static trace only; no dispatcher probe, no
`bun test`, no model provider.

## Method

1. Read the prompt-named docs (`lat.md/crops.md`, `crop-operations.md`, `land-water.md`,
   `weather.md`, `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`,
   `marketing-channels.md`, `events-markets.md`, `finance.md`, `tool-catalog.md`,
   `tool-domains.md`, `tool-plumbing.md`, `tools.md`) plus root `README.md` and `CHANGELOG.md`.
2. Started each stage at `TOOL_REGISTRY` → `exportToolSchemas` → `availableToolsForState` →
   `invokeTool` → handler → engine mutation → Night/scheduler → observation → ledger/scoring →
   `assertStateInvariants`.
3. Counted symbol declarations and callers with `rg -w` across `src/farmbench` (excluding tests)
   to identify zero-caller exports.
4. At no point did the audit read `plans/`/`deferred/` for current status, nor run tests.

## Type-checked anchors

All 43 anchors named by the prompt and its "post-remediation" notes resolve to existing files
and symbols. Occurrence counts are `rg -w <symbol> src/farmbench` (production code only):

| Anchor | Occurrences | Caller status |
|---|---|---|
| `catalog/crops.ts#loadCropCatalog` | present | live |
| `catalog/schemas.ts#CROP_IDS` | present | live |
| `catalog/seed-populations.ts#seedPopulationForCrop` | 9 | live |
| `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | present | live |
| `engine/timing-curves.ts#PLANTING_SLOPES` | present | live |
| `engine/timing-curves.ts#soilTemperatureGate` | 5 | live (zoned only) |
| `engine/timing-curves.ts#FINAL_PLANTING_DAYS` | present | live |
| `engine/crop-quality.ts#alfalfaEstablishmentFactor` | 3 | live (whole-field only) |
| `engine/crop-quality.ts#alfalfaStandAgeFactor` | 10 | live |
| `engine/crop-quality.ts#alfalfaForageQuality` | 2 | live |
| `engine/crop-quality.ts#rotationPathogenPressure` | 9 | live |
| `engine/phenology.ts#createCropStand` | present | live |
| `engine/yield.ts#WATER_STRESS_KY` | present | live |
| `engine/yield.ts#waterStressFactor` | 10 | **advisory only** (documented) |
| `engine/crop-nutrients.ts#applyCropNutrientUptake` | present | live |
| `engine/nutrient-demand.ts#cumulativeBetaUptake` | present | live |
| `engine/harvest.ts#harvestToInventory` | 11 | live |
| `engine/harvest.ts#moistureDiscountCents` | 7 | live (grain/elevator) |
| `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` | 2 | live (grain) |
| `engine/drying.ts#safeStorageMoisture` | 12 | live (grain) |
| `engine/crop-quality.ts#advanceStoredCropQuality` | 5 | live |
| `engine/storage-logistics.ts#siloHeatingRisk` | 21 | live (incl. `haySiloHeatingRisk`) |
| `engine/market-sale-paths.ts#settledLotPriceCents` | 32 | live (sole sale authority) |
| `engine/market-sale-paths.ts#GRADE_DISCOUNTS` | 34 | live |
| `engine/elevator.ts#buildSettlementTicket` | 13 | live |
| `tools/registry.ts#exportToolSchemas` | 13 | live |
| `engine/tick.ts#runTick` | 9 | live |
| `engine/observe.ts#buildObservation` | 17 | live |
| `engine/ledger.ts#postLedgerEntry` | 517 | live |
| `engine/scoring.ts#scoreFarmRun` | 27 | live |
| `engine/state/invariants.ts#assertStateInvariants` | 29 | live |
| `engine/agronomy.ts#waterStressKyDiagnostics` | 11 | live (observation/view/tool) |
| `engine/agronomy.ts#etWaterQualityCounterfactual` | 2 | live |
| `engine/weather.ts#cropCoefficient` | 3 | live |
| `engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS` | 2 | live |
| `engine/weather.ts#dailyWeather` | 95 | live |
| `engine/weather.ts#weatherYearFor` | **1** | **zero caller** (F-14) |
| `engine/phenology.ts#stageForStandGdd` | 2 | live |
| `engine/phenology.ts#solarGddModifier` | 2 | live |
| `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` | present | live |
| `engine/phenology.ts#advanceStandDayWithClimate` | **1** | **test-only**; live authority is `advanceCropStandTick` (F-14) |
| `engine/phenology.ts#advanceCropStandTick` | 10 | live |
| `engine/crop-zones.ts#zoneStandPlanterParity` | **1** | **zero caller** (F-14) |

## Prompt-named symbols that are not the live authority

| Prompt name | Reality |
|---|---|
| `advanceStandDayWithClimate` | Test-only wrapper; live per-day stand authority is `advanceCropStandTick`. |
| `waterStressFactor` | Advisory legacy helper; live water stress is the ET-deficit path (`WATER_STRESS_KY` / `etDeficitYieldFactor`). |
| `estimateFieldHarvestMoisturePct` | Grain/oilseed estimator; alfalfa uses `estimateHayHarvestMoisturePct` (through `estimateHarvestMoisture` hay branch). |
| `moistureDiscountCents` / `drydownMoisture` | Grain/elevator preview helpers; hay settlement uses `moistureCoupledHarvestLossPct` + the hay band. |

## Source traces executed for this report

- Catalog: `loadCropCatalog` → `parseCropCatalog` → `seedPopulationForCrop` → `get_crop_guide`
  / `get_field_status` read paths.
- Soil: `plantingSeedbedFactor`, `phQualityFactor`, `isTrafficable`, `soilTrafficabilityReason`,
  `compactionAfterPass`, `stoneBruiseDockagePct`, `isStoneSensitiveCrop`.
- Nutrition: `cropUptakeShapes` (alfalfa), `cumulativeBetaUptake`, `applyCropNutrientUptake`,
  `settleCropNutrientsAtHarvest`, `cropNitrogenFixationFraction`, `limeStaleStatus`.
- Weather: `dailyWeather`, `forecastWeatherWithConfidence`, `gddForDay`, `effectiveGddForDay`,
  `crustingEmergenceLossFraction`, `replantTriggered`, `evaluateCropKillGates`,
  `cureWindrowDay`, `estimateHayHarvestMoisturePct`.
- Harvest: `createHarvestWorkOrder`, `harvestGateOutcome`, `harvestWindowBlock`,
  `harvestImplementCoversCrop`, `machineCapabilityVerdict`, `harvestQualityOverlay`,
  `alfalfaForageQuality`, `harvestGradeForCrop`, `harvestToInventory`, `applyHarvestFieldChanges`,
  `settleZonedHarvest`.
- Forage: `forageCutBlockReason`, `advanceCuring`, `baleForage`, `advanceForageNight`,
  `forageLotSaleBlockReason`, `harvestQualityOverlay`, `sell_forage`.
- Sale/storage: `spotQuoteForLot`, `effectiveGradeForLot`, `settledLotPriceCents`,
  `lotQualityPricingInputs`, `gradeDiscountRate`, `buildSettlementTicket`, `sellSpotLot`,
  `advanceStoredCropQuality`.
- Invariants: `assertStateInvariants` (incl. `assertForageState`, `assertHarvestSummaryState`),
  `scoreFarmRun` NAV.

## Evidence classes used

| Class | Use in this report |
|---|---|
| `source-verified` | All code traces and source arithmetic in the stage files |
| `committed-artifact` | `tests/unit/entity-readiness/crops-alfalfa.test.ts` (ALF-01..14), `phenology-maturity-sweep.test.ts` (`[50,124,179]` cuts), `anti-mint.test.ts` |
| `runtime-probed` | **none** — no dispatcher run was authorised or executed |
| `historical` | none used to establish current status |

## Verification commands (reproducible, read-only)

- `rg -n "alfalfa" src/farmbench --glob '!*.test.ts'`
- `rg -n "export function (alfalfaEstablishmentFactor|alfalfaStandAgeFactor|alfalfaForageQuality)" src/farmbench/engine/crop-quality.ts`
- `rg -n -w "<symbol>" src/farmbench --glob '!*.test.ts'` for caller counts
- `rg -n "harvestWindowBlock|harvestGateOutcome|harvestImplementCoversCrop" src/farmbench`
- `rg -n "rainDamagePct" src/farmbench/engine/crop-zone-commit.ts src/farmbench/engine/crop-completion-harvest.ts`
- `rg -n "REPLANT_TRIGGERS|hasReplantTriggerForCrop|replantRecommended" src/farmbench`

## Residual risk

- Source-only conclusions are limited to what the tree expresses; no runtime behaviour was
  observed. A fixed-seed dispatcher probe remains the next step to confirm that the harvest
  window, zoned rain damage, wet-baling rejection and cut schedule behave as the defects predict.
- Any change to `lat.md/`, catalogs, tests, config or `src/` is out of scope for this audit.
