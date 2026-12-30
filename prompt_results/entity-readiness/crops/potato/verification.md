# Verification

Source re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.

## Method and limits

- **Evidence class:** `source-verified` only. No `runtime-probed` claim is made.
- **Runtime probe:** not performed. No fixed seed, ruleset, opening scenario or horizon was chosen (requires operator authorization for a minimal public-dispatcher probe). No `bun test` or full check chain was run.
- **Docs read:** all non-test Markdown files directly under `lat.md/`, plus `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` excluded.
- **Scope:** potato only; other crops/livestock/orchard/greenhouse/processing were read only where potato depends on them (crop-scoped machine, sprayer, buyer, storage, plow).
- **No files modified** outside this report folder (`prior/` and `probes/` do not exist and were not touched).

## Anchor verification

`occurrences` = non-test references in `src/` (`rg`), with the live caller noted where relevant.

| Anchor | Present | Exported | Live caller? | Evidence |
|---|---|---|---|---|
| `catalog/crops.ts#loadCropCatalog` | yes | yes | yes (loader) | source-verified |
| `catalog/crops.ts#findCropDefinition` | yes | yes | yes (`get_crop_guide`, `store_root_crop`) | source-verified |
| `catalog/crops.ts#SPECIALTY_CROP_IDS` | yes | yes | yes (`isSpecialtyCrop`) | source-verified |
| `catalog/schemas.ts#CROP_IDS` | yes | yes | yes (catalog validation) | source-verified |
| `catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes | yes (planting) | source-verified |
| `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | yes | yes | yes (`get_specialty_terms`, `sign_specialty_contract`) | source-verified |
| `engine/timing-curves.ts#PLANTING_SLOPES` | yes | yes | yes (plant completion, booking, seedbed assessment) | source-verified |
| `engine/timing-curves.ts#soilTemperatureGate` | yes | yes | zoned path + canola alert only (F-08) | source-verified |
| `engine/timing-curves.ts#calibratedPlantingSoilTempGate` | yes | yes | zoned path only (F-08) | source-verified |
| `engine/timing-curves.ts#FINAL_PLANTING_DAYS` | yes | yes | yes (plant booking + completion) | source-verified |
| `engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR` | yes | yes | yes (finalPlantingCoverage) | source-verified |
| `engine/timing-curves.ts#CONTRACT_GATED_CROPS` | yes | yes | yes (harvestReport) | source-verified |
| `engine/timing-curves.ts#CONTRACT_SALE_STRICT_CROPS` | yes | yes | yes (contractSaleMode → settledLotPriceCents) | source-verified |
| `engine/timing-curves.ts#contractSettlementMode` | yes | yes | yes (harvest) | source-verified |
| `engine/timing-curves.ts#contractSaleMode` | yes | yes | yes (sale settlement) | source-verified |
| `engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` | yes | yes | yes (harvest factor; docs) | source-verified |
| `engine/phenology.ts#createCropStand` | yes | yes | yes (plant completion) | source-verified |
| `engine/phenology.ts#gddForDay` | yes | yes | yes (agronomy) | source-verified |
| `engine/phenology.ts#stageForGdd` | yes | yes | yes (`stageForStandGdd`) | source-verified |
| `engine/phenology.ts#stageForStandGdd` | yes | yes | yes (stand advance) | source-verified |
| `engine/phenology.ts#advanceCropStandTick` | yes | yes | yes (live per-day) | source-verified |
| `engine/phenology.ts#advanceStandDayWithClimate` | yes | yes | **test-only** (no `src/` caller) | source-verified |
| `engine/phenology.ts#dailyQualityProduct` | yes | yes | yes (agronomy) | source-verified |
| `engine/phenology.ts#photoperiodFactor` | yes | yes | yes (agronomy) | source-verified |
| `engine/phenology.ts#predictedFloweringDayFor` | yes | yes | yes (createCropStand) | source-verified |
| `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` | yes | yes | yes | source-verified |
| `engine/yield.ts#WATER_STRESS_KY` | yes | yes | yes (`etDeficitYieldFactor`) | source-verified |
| `engine/yield.ts#waterStressFactor` | yes | yes | **advisory only** (documented) | source-verified |
| `engine/yield.ts#nitrogenStressFactor` | yes | yes | yes (`crop-nutrients`) | source-verified |
| `engine/crop-nutrients.ts#applyCropNutrientUptake` | yes | yes | yes (agronomy) | source-verified |
| `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` | yes | yes | yes (harvest) | source-verified |
| `engine/nutrient-demand.ts#cumulativeBetaUptake` | yes | yes | yes (nutrient demand) | source-verified |
| `engine/nutrient-demand.ts#betaUptakePeak` | yes | yes | yes (diagnostics) | source-verified |
| `engine/crop-quality.ts#potatoBlightPressure` | yes | yes | yes (agronomy) | source-verified |
| `engine/crop-quality.ts#potatoBlightQuality` | yes | yes | yes (agronomy daily quality) | source-verified |
| `engine/crop-quality.ts#potatoCureOutcome` | yes | yes | yes (harvest overlay, forecast) | source-verified |
| `engine/crop-quality.ts#potatoExcessNitrogenGradeFactor` | yes | yes | yes (harvest overlay) | source-verified |
| `engine/crop-quality.ts#rotationPathogenPressure` | yes | yes | yes (refinedRotationQualityFactor / harvest) | source-verified |
| `engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | yes (agronomy Night) | source-verified |
| `engine/crop-quality.ts#potatoCellarRotSharePct` | yes | yes | yes (Night decay, sale overlay) | source-verified |
| `engine/crop-quality.ts#rootCellarConditionMultiplier` | yes | yes | yes (Night decay) | source-verified |
| `engine/crop-quality.ts#potatoOutletGradeDecision` | yes | yes | yes (specialty sale) | source-verified |
| `engine/crop-quality.ts#potatoHoldingProfile` | yes | yes | yes (storage status/crop guide) | source-verified |
| `engine/storage-logistics.ts#binMixingSpoilageShare` | yes | yes | grain only (not root) | source-verified |
| `engine/harvest.ts#harvestToInventory` | yes | yes | yes (harvest completion) | source-verified |
| `engine/harvest.ts` `diggerTypeId` / `stoneStatePct` inputs | yes | — | **no production caller** (F-05) | source-verified |
| `engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes (all sale paths) | source-verified |
| `engine/market-sale-paths.ts#GRADE_DISCOUNTS` | yes | yes | yes (grade discount helper) | source-verified |
| `engine/market-sale-paths.ts#rootStorageSettlementDock` | yes | yes | yes (settledLotPriceCents) | source-verified |
| `engine/elevator.ts#buildSettlementTicket` | yes | yes | yes (elevator settlements) | source-verified |
| `tools/registry.ts#exportToolSchemas` | yes | yes | yes (provider schemas) | source-verified |
| `engine/tick.ts#runTick` | yes | yes | yes | source-verified |
| `engine/observe.ts#buildObservation` | yes | yes | yes | source-verified |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | source-verified |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | source-verified |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes (tick) | source-verified |
| `engine/agronomy.ts#waterStressKyDiagnostics` | yes | yes | yes (observe/views/registry) | source-verified |
| `engine/agronomy.ts#etWaterQualityCounterfactual` | yes | yes | yes (agronomy) | source-verified |
| `engine/weather.ts#cropCoefficient` / `#CROP_COEFFICIENT_STAGE_BANDS` | yes | yes | yes (ET) | source-verified |
| `engine/weather.ts#dailyWeather` / `#weatherYearFor` | yes | yes | yes | source-verified |
| `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | yes | yes | yes (dispatch/activation) | source-verified |
| `engine/machinery.ts#headerCoversCrop` | yes | yes | yes (capability verdict) | source-verified |

Additional anchors verified from the prompt section 4 list: `engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`, `#phQualityFactor`, `#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; `engine/soil-grading.ts#soilClassYieldMultiplier`; `engine/pests.ts#potato_late_blight`, `#potato_pvy`, `#potato_blackleg`, `#CROP_SPRAY_WINDOWS`, `#cropSprayWindowAlert`; `engine/field-history.ts#PLOW_OBLIGATION_HISTORY_MARKERS`, `#plowObligationFromHistory`; `engine/crop-completion.ts#potatoBlightProtectantWindow`; `engine/crop-completion-harvest.ts` potato branches; `tools/harvest-gates.ts#harvestWindowBlock`.

## Commands run (read-only)

- `rg -n "potato" src/farmbench` (catalog, engine, registry, tests excluded where noted)
- `rg -n "potatoCureOutcome|potatoBlightPressure|..." src/farmbench`
- `rg -n "settledLotPriceCents|contractSettlementMode|contractSaleMode|CONTRACT_FALLBACK_FACTOR" src/farmbench`
- `rg -n "advanceStoredCropQuality" src/farmbench`
- `rg -n "diggerTypeId|stoneStatePct" src/farmbench`
- direct reads of `catalog/data/crops/potato.json`, `catalog/data/grain-handling.json`, `catalog/data/equipment.json`, `catalog/data/markets/markets.json`, the quality/harvest/sale/storage/timing modules.
- `ls` / `cat` of `lat.md/*.md` (design docs).

## Things not verified

- No runtime probe: dispatcher validation, `availableToolsForState`, phase locks, capacity/cash gates, scheduler binding, terminal state in a 365-day run, and realised economics were not exercised.
- No `bun test` / full check chain (prompt forbids).
- No committed-artifact claim was used for any statement.

## Summary

- Anchors checked: 64; missing: 0; unexported: 0.
- Zero live callers: `advanceStandDayWithClimate` (documented test-only), `diggerTypeId`/`stoneStatePct` harvest inputs (F-05), `waterStressFactor` (documented advisory).
- Unresolved lat.md references: 0 (all cited docs exist).
