# Verification

Static verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
Evidence class: `source-verified` only. No runtime probe, `bun test`, check chain, or
provider call was executed.

## Method

1. Read the required `lat.md/` design docs and root `README.md` / `CHANGELOG.md`.
2. Enumerated every `src/...ts#symbol` anchor named by the prompt and verified file
   presence, symbol presence, export status and identifier occurrence counts across `src/`.
3. Traversed the public surface: `TOOL_REGISTRY` → `availableToolsForState` →
   `exportToolSchemas`/`fallbackArgKeysFor` → handler → engine mutation →
   scheduler/Night → observation → ledger/NAV → invariants, recording the source symbol
   for each stage document.
4. Checked the §4 specific-symbol list and the post-remediation notes; none of the
   resolved items were re-filed.

## Source symbol anchors

| Anchor | File | Symbol | Exported | Callers/occurrences (src) |
|---|---|---|---|---|
| `catalog/crops.ts#loadCropCatalog` | yes | yes | yes | 4 |
| `catalog/schemas.ts#CROP_IDS` | yes | yes | yes | 6 |
| `catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes | yes | 11 |
| `engine/varieties.ts#VARIETIES` | yes | yes | yes | 4 |
| `engine/varieties.ts#varietiesForCrop` | yes | yes | yes | 3 |
| `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | yes | yes | yes | 22 |
| `engine/phenology.ts#createCropStand` | yes | yes | yes | 10 |
| `engine/phenology.ts#gddForDay` | yes | yes | yes | multiple |
| `engine/phenology.ts#stageForGdd` | yes | yes | yes | multiple |
| `engine/phenology.ts#stageForStandGdd` | yes | yes | yes | 2 |
| `engine/phenology.ts#advanceStandDayWithClimate` | yes | yes | yes | **1 (declaration only — F-05)** |
| `engine/phenology.ts#effectiveGddForDay` | yes | yes | yes | 3 |
| `engine/phenology.ts#dailyQualityProduct` | yes | yes | yes | 4 |
| `engine/phenology.ts#predictedFloweringDayFor` | yes | yes | yes | live |
| `engine/timing-curves.ts#PLANTING_SLOPES` | yes | yes | yes | 17 |
| `engine/timing-curves.ts#calibratedPlantingYieldFactor` | yes | yes | yes | live (crop-completion) |
| `engine/timing-curves.ts#calibratedPlantingSoilTempGate` | yes | yes | yes | 3 |
| `engine/timing-curves.ts#crustingEmergenceLossFraction` | yes | yes | yes | 7 |
| `engine/timing-curves.ts#replantTriggered` | yes | yes | yes | 5 |
| `engine/timing-curves.ts#floweringHeatYieldFactor` | yes | yes | yes | 4 |
| `engine/timing-curves.ts#finalPlantingCoverage` | yes | yes | yes | live |
| `engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR` | yes | yes | yes | live |
| `engine/timing-curves.ts#greenSnapFactor` | yes | yes | yes | **1 (declaration only — F-03)** |
| `engine/timing-curves.ts#contractSettlementMode` | yes | yes | yes | live |
| `engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` | yes | yes | yes | live |
| `engine/timing-curves.ts#MULCH_BONUS_CROPS` | yes | yes | yes | live |
| `engine/yield.ts#WATER_STRESS_KY` | yes | yes | yes | 8 |
| `engine/yield.ts#waterStressFactor` | yes | yes | yes | 10 (advisory) |
| `engine/yield.ts#continuousCornYieldFactor` | yes | yes | yes | 2 |
| `engine/yield.ts#consecutiveCornSeasons` | yes | yes | yes | 2 |
| `engine/yield.ts#harvestedYield` | yes | yes | yes | live |
| `engine/crop-nutrients.ts#applyCropNutrientUptake` | yes | yes | yes | 4 |
| `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` | yes | yes | yes | 5 |
| `engine/crop-nutrients.ts#nitrogenFruitSetFactor` | yes | yes | yes | 2 |
| `engine/nutrient-demand.ts#cumulativeBetaUptake` | yes | yes | yes | 3 |
| `engine/nutrient-demand.ts#betaUptakePeak` | yes | yes | yes | 2 |
| `engine/fertilizer.ts#fertilizerNutrientApplication` | yes | yes | yes | 5 |
| `engine/soil.ts#dailyDenitrificationLossKgHa` | yes | yes | yes | 3 |
| `engine/soil.ts#nutrientMassBalance` | yes | yes | yes | 4 |
| `engine/harvest.ts#harvestToInventory` | yes | yes | yes | 10 |
| `engine/harvest.ts#combineLossFromSettings` | yes | yes | yes | 5 |
| `engine/harvest.ts#headerMismatchOutcome` | yes | yes | yes | 4 |
| `engine/harvest.ts#rockIngestionOutcome` | yes | yes | yes | 4 |
| `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` | yes | yes | yes | 2 (via calibrated wrapper) |
| `engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` | yes | yes | yes | 3 |
| `engine/drying.ts#estimateDrying` | yes | yes | yes | 9 |
| `engine/drying.ts#planDryerBatch` | yes | yes | yes | 4 |
| `engine/drying.ts#dryerBatchFuelGallons` | yes | yes | yes | 3 |
| `engine/drying.ts#aerationEquilibriumMoisturePct` | yes | yes | yes | 4 |
| `engine/drying.ts#mycotoxinRiskIndex` | yes | yes | yes | 51 |
| `engine/crop-quality.ts#grainGradeAfterDrying` | yes | yes | yes | 4 |
| `engine/crop-quality.ts#grainGradeAfterStorageDays` | yes | yes | yes | 5 |
| `engine/storage-logistics.ts#binMixingSpoilageShare` | yes | yes | yes | 3 |
| `engine/storage-logistics.ts#siloHeatingRisk` | yes | yes | yes | 37 |
| `engine/storage-logistics.ts#advanceWetHoldingClocks` | yes | yes | yes | 2 |
| `engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | yes | live |
| `engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 |
| `engine/elevator.ts#buildSettlementTicket` | yes | yes | yes | 13 |
| `engine/specialty-contracts.ts#identityPreservedSettlementCents` | yes | yes | yes | 5 |
| `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` | yes | yes | yes | 3 |
| `tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 7 |
| `engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 14 |
| `engine/agronomy.ts#waterStressKyDiagnostics` | yes | yes | yes | 11 |
| `engine/agronomy.ts#etWaterQualityCounterfactual` | yes | yes | yes | 2 |
| `engine/weather.ts#cropCoefficient` | yes | yes | yes | 3 |
| `engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS` | yes | yes | yes | 2 |
| `engine/weather.ts#dailyWeather` | yes | yes | yes | 96 |
| `engine/weather.ts#weatherYearFor` | yes | yes | yes | **1 (declaration only — F-01)** |
| `engine/phenology.ts#solarGddModifier` | yes | yes | yes | 2 |
| `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` | yes | yes | yes | 7 |

Zero-caller helpers (beyond declarations): `weatherYearFor`, `greenSnapFactor`,
`advanceStandDayWithClimate`.

## Source files cited

All present: `src/farmbench/catalog/crops.ts`, `catalog/schemas.ts`,
`catalog/seed-populations.ts`, `catalog/data/crops/corn.json`, `catalog/data/crops/corn_early.json`,
`catalog/data/varieties/varieties.json`, `catalog/data/equipment.json`,
`catalog/data/grain-handling.json`, `catalog/data/markets/markets.json`,
`engine/varieties.ts`, `engine/specialty-contracts.ts`, `engine/phenology.ts`,
`engine/timing-curves.ts`, `engine/yield.ts`, `engine/soil.ts`, `engine/soil-grading.ts`,
`engine/crop-nutrients.ts`, `engine/nutrient-demand.ts`, `engine/fertilizer.ts`,
`engine/crop-interventions.ts`, `engine/crop-operations.ts`, `engine/crop-completion.ts`,
`engine/crop-completion-harvest.ts`, `engine/harvest.ts`, `engine/harvest-moisture.ts`,
`engine/drying.ts`, `engine/storage-logistics.ts`, `engine/crop-quality.ts`,
`engine/elevator.ts`, `engine/market-sale-paths.ts`, `engine/reputation.ts`,
`engine/agronomy.ts`, `engine/agronomy-field-weather.ts`, `engine/weather.ts`,
`engine/crop-kill-gates.ts`, `engine/tick.ts`, `engine/observe.ts`, `engine/observe-views.ts`,
`engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`,
`engine/state/invariants-extra.ts`, `engine/scheduler/work-orders.ts`,
`tools/registry.ts`, `tools/registry/observability.ts`, `tools/registry/field-work.ts`,
`tools/registry-work-order-planting.ts`, `tools/registry-work-order-harvest.ts`,
`tools/registry/markets-tool-sell-spot.ts`, `tools/registry/markets-specialty.ts`,
`tools/registry/market-channels.ts`, `tools/registry/logistics.ts`, `tools/registry/storage.ts`,
`tools/registry/community.ts`, `tools/input-schema-fallbacks.ts`, `tools/harvest-gates.ts`.

## lat.md references

All resolved: `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/land-water.md`,
`lat.md/weather.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/scheduler.md`,
`lat.md/machinery-labor.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`,
`lat.md/finance.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`,
`lat.md/tool-plumbing.md`, `README.md`, `CHANGELOG.md`.

## Summary

- Anchors checked: 78
- Missing anchors: 0
- Zero-caller anchors: 3 (`weatherYearFor`, `greenSnapFactor`, `advanceStandDayWithClimate`)
- Unexported anchors: 0
- `lat.md` references unresolved: 0
- Runtime probes: 0

## Post-implementation verification (2027-01-01)

Re-ran targeted checks after implementing F-01..F-07. The historical probe
section above is preserved; the zero-caller-anchor status has changed.

### Anchor re-check

- `weatherYearFor` — no longer exported by `src/farmbench/engine/weather.ts`
  (`rg -n weatherYearFor src/` exits 1; matches remain only in prompt text).
- `greenSnapFactor` — now called from `src/farmbench/engine/agronomy.ts`
  (whole-field `physicalQualityRaw` fold and zone `physicalQuality`).
- `advanceStandDayWithClimate` — live caller in
  `src/farmbench/engine/observe-views.ts` (`nextDayProjection`).
- Zero-caller anchors in corn scope: **0**.

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/crops-corn-impl.test.ts` | 11 pass, 0 fail |
| `bun test tests/unit/entity-readiness/crops-corn.test.ts` | 10 pass, 0 fail |
| `bun test tests/unit/entity-readiness/crops-corn-early.test.ts` | 16 pass, 2 fail (pre-existing, unrelated to this work: CE-04 `DEADLINE_PASSED`, CE-05 `corn_full_110rm` expectation) |
| `bun test tests/unit/engine/calibrated-agronomy.test.ts` | 7 pass, 1 fail (pre-existing `spring_grain` min-soil-temp assertion, unrelated) |
| `bun test tests/unit/catalog/crops.test.ts tests/unit/catalog/cross-references.test.ts` | 7 pass, 0 fail |
| `bun test tests/unit/engine/crop-completion.test.ts` | 7 pass, 0 fail |
| `bun test tests/unit/engine/zone-rollup-readiness.test.ts` | 5 pass, 0 fail |
| `bun test tests/unit/entity-readiness/crops-soybean.test.ts` | 14 pass, 0 fail |
| `bunx biome check <15 touched files>` | 0 errors (warnings only) |

No full-suite, type check, build, golden recomputation or reference-year run was
executed (scope-limited compute, per instructions). No golden/reference artifacts
changed by these edits.
