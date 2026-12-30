# Verification — corn

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree (source
unchanged since the 2026-12-28 prior audit in this folder; all F1–F7 re-verified
still open).

## Run identity and evidence classes

- Seed `1`, ruleset `standard`, canonical `standard` opening, observability
  `full`, livestock detail `herd`, perturbation `baseline`, difficulty
  `standard`, stance `pragmatist`, 365-day horizon (730 for year-boundary).
- **Evidence classes used:** `source-verified` and `committed-artifact`.
  `historical` was read only as leads. **No `runtime-probed` evidence exists** —
  no dispatcher probe, test, lint, typecheck, `lat check`, full check chain or
  live provider was run; no operator authorization was provided or exercised.
- Seed repeats `2` and `3` and `realism_v1` microclimate probes were **not**
  executed. All statements are source-derived.
- Files checked (non-test Markdown under `lat.md/` plus root docs):
  `README.md`, `CHANGELOG.md`, and the `lat.md/` documents including
  `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `crops.md`,
  `crop-operations.md`, `weather.md`, `state-model.md`, `invariants.md`,
  `scoring.md`, `finance.md`, `finance-night.md`, `scheduler.md`,
  `precision-agronomy.md`, `environmental-systems.md`, `land-water.md`,
  `marketing-channels.md`, `compliance-trade.md`, `season-workflows.md`,
  `tool-domains.md`, `catalog.md`, `persistence.md`, `engine-support.md`,
  `events-markets.md`, `glossary.md`, `architecture.md`, `state-seams.md`.
  `lat.md/tests/**` and `lat.md/.cache/**` were excluded; `plans/`, `deferred/`,
  prior `prompt_results/` and old prompt text were not treated as current status.

## Source-symbol anchors

The following audit anchors were resolved by direct file/symbol/identifier
search against current `src/`. All listed files/symbols are present; the
symbols are exported where used. (Re-verified again on 2026-12-29; unchanged from
the prior audit's anchor table.)

| Anchor | File | Symbol resolved | Identifier uses beyond decl |
|---|---|---|---|
| `catalog/data/crops/corn.json` | yes | committed catalog | n/a |
| `src/farmbench/catalog/crops.ts` | yes | `loadCropCatalog`, `findCropDefinition`, `STORAGE_SENSITIVE_CROP_IDS`, `SPECIALTY_CROP_IDS` | yes |
| `src/farmbench/catalog/schemas.ts` | yes | `CROP_IDS` | yes |
| `src/farmbench/catalog/seed-populations.ts` | yes | `seedPopulationForCrop`, `SEED_BUSHEL_CROP` | yes |
| `src/farmbench/engine/drying.ts` | yes | `grainHandlingCropIdFor`, `estimateDrying`, `safeStorageMoisture`, `mycotoxinRiskIndex`, `grainNightShrinkLoss`, `binEntryAllowed`, `effectiveGradeForLot` | yes |
| `src/farmbench/engine/scenario.ts` | yes | `buildStartingState` | yes |
| `src/farmbench/tools/work-order-planning.ts` | yes | `plantingWindowsForCrop`, `plantingWindowDeadlines`, `outsideCatalogWindowWarning`, `plantingFrostStandFails` | yes |
| `src/farmbench/tools/registry-work-order-planting.ts` | yes | `createPlantingWorkOrder`, `createZonedPlantingWorkOrder`, `plantingFrostAssessment`, `plantingSeedbedAssessment` | yes |
| `src/farmbench/engine/timing-curves.ts` | yes | `PLANTING_SLOPES`, `plantingDateYieldFactor`, `calibratedPlantingYieldFactor`, `CALIBRATED_PLANTING_WINDOWS`, `calibratedPlantingCropForCrop`, `clamp`, `soilTemperatureGate`, `calibratedPlantingSoilTempGate`, `FINAL_PLANTING_DAYS`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`, `crustingEmergenceLossFraction`, `replantTriggered`, `replantEconomics`, `frostKillFactor`, `greenSnapFactor`, `MULCH_BONUS_CROPS`, `shatterLossFactor`, `standingShatterPct`, `floweringHeatYieldFactor`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR` | yes |
| `src/farmbench/engine/phenology.ts` | yes | `createCropStand`, `gddForDay`, `stageForGdd`, `stageForStandGdd`, `advanceStandDayWithClimate`, `effectiveGddForDay`, `predictedFloweringDayFor`, `daysPastMaturityForStand` | yes |
| `src/farmbench/engine/yield.ts` | yes | `WATER_STRESS_KY`, `waterStressFactor` (advisory), `nitrogenStressFactor`, `continuousCornYieldFactor`, `hailDamageFactor`, `diseaseSeverityYieldFactor`, `lodgingStressFactor`, `soilMemoryYieldFactor`, `waterStressCropIdFor` | yes |
| `src/farmbench/engine/agronomy.ts` | yes | `waterStressKyDiagnostics`, `etWaterQualityCounterfactual`, `createAgronomySystem`, `pestPressureComponents`, `isTrafficable` | yes |
| `src/farmbench/engine/weather.ts` | yes | `dailyWeather`, `fieldWeatherProfileForField`, `FROST_CROP_HARDINESS_C`, `frostHardinessForCrop`, `fieldLocationFromId`, `driftDepositionFactor` | yes |
| `src/farmbench/engine/crop-nutrients.ts` | yes | `applyCropNutrientUptake`, `settleCropNutrientsAtHarvest` | yes |
| `src/farmbench/engine/nutrient-demand.ts` | yes | `cumulativeBetaUptake`, `betaUptakePeak` | yes |
| `src/farmbench/engine/fertilizer.ts` | yes | `fertilizerNutrientApplication` | yes |
| `src/farmbench/engine/soil.ts` | yes | `dailyDenitrificationLossKgHa`, `advanceWeedSeedbank`, `isTrafficable` | yes |
| `src/farmbench/engine/application-constraints.ts` | yes | `DEFAULT_WEED_SEEDBANK`, `weedStageFromSeedbank`, `mechanicalSeedbankAfter` | yes |
| `src/farmbench/engine/agronomy.ts` | yes | `weededRecently` | yes |
| `src/farmbench/engine/soil-grading.ts` | yes | `compactionUplift` | yes |
| `src/farmbench/engine/crop-completion.ts` | yes | `applyCropWorkOrderCompletion`, `applyPlantCompletion` (internal), `harvestDelayDays` | yes |
| `src/farmbench/engine/harvest.ts` | yes | `harvestToInventory`, `combineLossFromSettings`, `headerMismatchOutcome`, `rockIngestionOutcome`, `drydownMoisture`, `moistureDiscountCents`, `sproutDamagePctForHarvest` | yes |
| `src/farmbench/tools/registry-work-order-harvest.ts` | yes | `harvestHorizonDaysForCrop`, `createHarvestWorkOrder` | yes |
| `src/farmbench/engine/run-config.ts` | yes | `requiredHarvestHorizonDays`, `HARVEST_HORIZON_REQUIREMENTS` | yes |
| `src/farmbench/engine/harvest-moisture.ts` | yes | `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct` | yes |
| `src/farmbench/engine/crop-quality.ts` | yes | `grainGradeAfterDrying`, `grainGradeAfterStorageDays`, `rotationPathogenPressure`, `cropQualityRefusal`, `continuousCorn` helpers | yes |
| `src/farmbench/engine/grade-discounts.ts` | yes | `GRADE_DISCOUNTS`, `CANONICAL_GRADE_DISCOUNTS`, `worstGrade` | yes |
| `src/farmbench/engine/storage-logistics.ts` | yes | `binMixingSpoilageShare`, `siloHeatingRisk`, `advanceWetHoldingClocks`, `binMixingDecision`, `binSpoilageLossBu`, `storageCapacityAvailable`, `coStoredContagionUplift` | yes |
| `src/farmbench/engine/pests.ts` | yes | `advancePestPressure`, `pestGraduatedLossShare`, `diseaseInfectionPressure`, `pestSettledValueFactor`, `pestObservationAlerts`, `PEST_PROFILES` | yes |
| `src/farmbench/engine/market-sale-paths.ts` | yes | `settledLotPriceCents` | yes |
| `src/farmbench/engine/elevator.ts` | yes | `buildSettlementTicket` | yes |
| `src/farmbench/engine/observe.ts` | yes | `buildObservation` | yes |
| `src/farmbench/engine/tick.ts` | yes | `runTick`, `CANONICAL_SYSTEM_ORDER` | yes |
| `src/farmbench/engine/ledger.ts` | yes | `postLedgerEntry`, `postCappedLiabilityOnce` | yes |
| `src/farmbench/engine/scoring.ts` | yes | `computeNav`, `forcedLiquidationBreakdown`, `scoreFarmRun`, `bankruptcyReason`, `cropAssetValues`, `FORCED_LIQUIDATION_HAIRCUTS` | yes |
| `src/farmbench/engine/state/invariants.ts` | yes | `assertStateInvariants` | yes |
| `src/farmbench/tools/registry.ts` | yes | `TOOL_REGISTRY`, `availableToolsForState`, `exportToolSchemas`, `findTool` | yes |
| `src/farmbench/engine/field-history.ts` | yes | `UNHARVESTED_HISTORY_MARKERS`, `unharvestedCarryoverFitnessFactor`, `withFieldHistory`, `rotationAcceptance` | yes |
| `src/farmbench/engine/crop-valuation.ts` | yes | `growingCropValueCents`, `perennialStandValueCents` | yes |
| `src/farmbench/tools/harvest-gates.ts` | yes | `harvestWindowBlock` | yes |

No anchor from the prompt failed to resolve. Two prompt-adjacent helpers are
**advisory by design** and are not counted as live consequences:
`timing-curves.ts#lodgingLossFactor` and `timing-curves.ts#waterStressFactor`
(live paths are `lodgingStressFactor` and `WATER_STRESS_KY` respectively).

## Source-derived arithmetic checks

| Check | Calculation | Result |
|---|---|---|
| Planting date factor, whole-field calibrated | `CALIBRATED_PLANTING_WINDOWS.corn`; day 156 = tier 131–140 + 141–156 | `0.71` |
| Final-planting void | `finalPlantingCoverage(..., day 156, false)` → `void_uninsured`, × `FINAL_PLANTING_VOID_FACTOR` 0.7 | `0.497` combined |
| Planting date factor, live zoned path | `PLANTING_SLOPES.corn`: optimum 121, late 0.009/day; day 156 = 1 − 35×0.009 | `0.685` (no final void) |
| Catalog optimum disagreement | `CALIBRATED_PLANTING_WINDOWS.corn` 110–125 vs catalog 115–140 vs `PLANTING_SLOPES` day 121 | Documented mismatch (F2) |
| Frost kill threshold | `FROST_CROP_HARDINESS_C.corn=2`, `frostKillFactor = 1 − (2−min)/2.2`; zero at `min = −0.2 °C` | kill at −0.2 °C (unhardened) |
| Standing shatter | `shatterLossFactor(20, days) = 1 − 0.004×days`; `standingShatterPct` = 100% at 250 days | `0.4%/day`, capped 100% |
| Harvest moisture loss | 24% wet: `2 + 0.4×(24−15) + 0.3×days` | `5.6% + 0.3%/day` |
| Wet-bin heating | `SILO_HEATING_GRAIN_THRESHOLDS` 20% / 20 °C / 24 h | fires at 24% / 25 °C / 48 h |
| Mycotoxin threshold | `mycotoxinRiskIndex >= 50` → `effectiveGradeForLot = 'sample'`; `GRADE_DISCOUNTS.sample=0.15` | 15% price haircut; no corn zero-pay branch |
| Harvest lot gross ceiling | 40 ac × 220 bu/ac × 460¢/bu | `4,048,000¢` (pre-quality/loss) |
| Seed cost | `seed-corn` 1¢/seed × 33,500 seeds/ac × 40 ac | `1,340,000¢` (provisional, estimate/low) |
| Growing NAV vs shatter | 40 ac × 210 bu/ac × (460−92)¢ | `3,091,200¢`; 80% shatter would price 20% (`618,240¢`) |
| Harvest horizon | `requiredHarvestHorizonDays('corn', 0)` → `undefined` → 365 days | no 730-day requirement (unlike winter wheat) |

## Replay / year-boundary assertions (source-derived)

- No reset at `day === 365`: `field.cropStand`, `shatterPct`, `weedSeedbank`,
  `compaction`, `fieldHistory`/`zoneHistories`, lot moisture/grade and ledger
  balances are not cleared by any day-365 branch. `daysPastMaturityForStand`
  uses `yearIndex*365+day`, so delayed harvest grows across years.
- `writeCarryOverFieldMarker` at the day-365 Night is a **no-op** for corn (F1):
  the only published markers are `pumpkin` and `dry_bean`.
- `terminate_crop` clears `cropStand` without writing history; unharvested corn's
  legacy disappears once cleared (F1).
- `withHarvestHistoryOncePerCropYear` writes `completedClock.yearIndex`, so a
  stand harvested after rollover misdates its history row (F6).
- `growingCropValueCents` ignores `stand.shatterPct`; a mature standing crop
  remains valued at `biologicalYieldPerAcre × acres × netPrice` in holding and
  forced NAV (0.85) (F3).
- `assertStateInvariants` protects ledger cash parity, journal/machine/field ids
  and quantities; it does **not** bound `stand.shatterPct` (producer clamps it).
- No runtime replay was executed; all of the above are source assertions.

## Explicit non-re-probed statements

- No fixed-seed public-dispatcher probe was authorized or run.
- No tests (`bun test`), lint, typecheck, `lat check`, full check chain or live
  providers were executed.
- Therefore the overall verdict is a **static source-supported** verdict; the
  economic result and seed `2`/`3` variance are **not verified**.
- Any statement in the report marked "source-derived" is a static calculation,
  not an observed runtime outcome.

## Anchor summary

- Prompt anchors resolved: 38/38 (all files and symbols present; see table).
- Missing files/symbols: 0.
- Zero-caller cited helpers (advisory only, not consequence): 2
  (`lodgingLossFactor`, `waterStressFactor`), both labelled advisory in source.
- `lat.md` references used: read directly; no unresolved heading anchors.
- Source-derived findings: **3 High, 3 Medium, 1 Low** (see
  [findings-and-fixes.md](findings-and-fixes.md)).
