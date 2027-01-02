# Verification

Source re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.

## Method and limits

- **Evidence class:** `source-verified` for every claim; `committed-artifact` for the decided phenology maturity-sweep golden table; `source-derived arithmetic` for the GDD/delay computation using pure engine helpers (`runDayFromCalendarDate`, `dailyWeather`, `gddForDay`). No `runtime-probed` claim is made.
- **Runtime probe:** not performed. No fixed seed, ruleset, opening scenario or horizon was chosen (requires operator authorization for a minimal public-dispatcher probe). No `bun test` or full check chain was run; no live model provider was called.
- **Docs read:** every non-test Markdown file directly under `lat.md/`, plus `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` excluded.
- **Scope:** sugar beets only; livestock/orchard/greenhouse/processing/other crops read only where sugar beets depend on them (crop-scoped lifter, cooperative buyer, clamp, next-season plow).
- **No files modified** outside this report folder (`prior/` and `probes/` did not exist and were not touched).

## Anchor verification

`occurrences` = live references in `src/` (`rg`), with the live caller noted where relevant.

| Anchor | Present | Exported | Live caller? | Evidence |
|---|---|---|---|---|
| `catalog/crops.ts#loadCropCatalog` | yes | yes | yes (loader) | source-verified |
| `catalog/crops.ts#findCropDefinition` | yes | yes | yes (`get_crop_guide`, `store_root_crop`) | source-verified |
| `catalog/crops.ts#SPECIALTY_CROP_IDS` | yes | yes | yes (`isSpecialtyCrop`, `get_crop_guide`) | source-verified |
| `catalog/schemas.ts#CROP_IDS` | yes | yes | yes (catalog validation) | source-verified |
| `catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes | yes (planting) | source-verified |
| `catalog/seed-populations.ts#seedPopulationForCrop` (sugar_beet = 55,000/ac) | yes | yes | yes | source-verified |
| `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | yes | yes | yes (`get_specialty_terms`; no sugar-beet programme) | source-verified |
| `engine/timing-curves.ts#PLANTING_SLOPES` | yes | yes | yes (booking, seedbed assessment, settlement) | source-verified |
| `engine/timing-curves.ts#soilTemperatureGate` | yes | yes | zoned path only (`crop-zones.ts:381`) | source-verified |
| `engine/timing-curves.ts#calibratedPlantingSoilTempGate` | yes | yes | zoned path only | source-verified |
| `engine/timing-curves.ts#FINAL_PLANTING_DAYS` | yes | yes | yes (booking + completion) | source-verified |
| `engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR` | yes | yes | yes (`finalPlantingCoverage`) | source-verified |
| `engine/timing-curves.ts#CONTRACT_GATED_CROPS` | yes | yes | yes (harvest report, guide) | source-verified |
| `engine/timing-curves.ts#contractSettlementMode` | yes | yes | yes (harvest/zone/obs) | source-verified |
| `engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` | yes | yes | yes (harvest factor, guide) | source-verified |
| `engine/phenology.ts#createCropStand` | yes | yes | yes (plant completion) | source-verified |
| `engine/phenology.ts#gddForDay` | yes | yes | yes (agronomy, sweep) | source-verified |
| `engine/phenology.ts#stageForGdd` | yes | yes | yes (`stageForStandGdd`) | source-verified |
| `engine/phenology.ts#stageForStandGdd` | yes | yes | yes (stand advance) | source-verified |
| `engine/phenology.ts#advanceCropStandTick` | yes | yes | yes (live per-day) | source-verified |
| `engine/phenology.ts#advanceStandDayWithClimate` | yes | yes | **test-only** (F-11) | source-verified |
| `engine/phenology.ts#dailyQualityProduct` | yes | yes | yes (agronomy) | source-verified |
| `engine/phenology.ts#photoperiodFactor` | yes | yes | yes (effectiveGddForDay) | source-verified |
| `engine/phenology.ts#effectiveGddForDay` | yes | yes | yes (agronomy) | source-verified |
| `engine/phenology.ts#predictedFloweringDayFor` | yes | yes | yes (createCropStand) | source-verified |
| `engine/phenology.ts#solarGddModifier` | yes | yes | yes (effectiveGddForDay) | source-verified |
| `engine/yield.ts#WATER_STRESS_KY` | yes | yes | yes (`etDeficitYieldFactor`) | source-verified |
| `engine/yield.ts#waterStressFactor` | yes | yes | **advisory only** (documented) | source-verified |
| `engine/yield.ts#nitrogenStressFactor` | yes | yes | yes (`crop-nutrients`) | source-verified |
| `engine/crop-nutrients.ts#applyCropNutrientUptake` | yes | yes | yes (agronomy) | source-verified |
| `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` | yes | yes | yes (harvest + zones) | source-verified |
| `engine/nutrient-demand.ts#cumulativeBetaUptake` | yes | yes | yes (nutrient demand) | source-verified |
| `engine/nutrient-demand.ts#betaUptakePeak` | yes | yes | yes (diagnostics) | source-verified |
| `engine/fertilizer.ts#fertilizerNutrientApplication` | yes | yes | yes (crop operations) | source-verified |
| `engine/crop-quality.ts#SUGAR_BEET_QUALITY_BANDS` | yes | yes | yes (grade, guide, observability) | source-verified |
| `engine/crop-quality.ts#sugarBeetQuality` | yes | yes | yes (harvest overlay, field status) | source-verified |
| `engine/crop-quality.ts#sugarBeetStorability` | yes | yes | yes (harvest overlay) | source-verified |
| `engine/crop-quality.ts#rootHoldingDays` | yes | yes | yes (holding status/alert, storage) | source-verified |
| `engine/crop-quality.ts#rootHoldingWindowStatus` | yes | yes | yes (storage status, observation) | source-verified |
| `engine/crop-quality.ts#rootHoldingAlerts` | yes | yes | yes (observation) | source-verified |
| `engine/crop-quality.ts#rootFrostExposureLossPct` | yes | yes | yes (applyRootFrostExposure) | source-verified |
| `engine/crop-quality.ts#applyRootFrostExposure` | yes | yes | yes (agronomy Night) | source-verified |
| `engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | yes (agronomy Night) | source-verified |
| `engine/crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` | yes | yes | yes (Night decay) | source-verified |
| `engine/crop-quality.ts#rotationPathogenPressure` | yes | yes | yes (refinedRotationQualityFactor, observability) | source-verified |
| `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` | yes | yes | yes (planting, quality) | source-verified |
| `engine/storage-logistics.ts#binMixingSpoilageShare` | yes | yes | grain only (not root) | source-verified |
| `engine/harvest.ts#harvestToInventory` | yes | yes | yes (harvest completion) | source-verified |
| `engine/harvest.ts#moistureDiscountCents` | yes | yes | yes (elevator grain path; not root) | source-verified |
| `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` | yes | yes | grain/hay; root returns null | source-verified |
| `engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes (all sale outlets) | source-verified |
| `engine/market-sale-paths.ts#GRADE_DISCOUNTS` | yes | yes | yes (grade discount helpers) | source-verified |
| `engine/market-sale-paths.ts#rootStorageSettlementDock` | yes | yes | yes (settledLotPriceCents) | source-verified |
| `engine/elevator.ts#buildSettlementTicket` | yes | yes | yes (elevator only) | source-verified |
| `engine/marketing-contracts.ts#settleDueForwardContracts` | yes | yes | yes (Night) | source-verified |
| `tools/registry.ts#exportToolSchemas` | yes | yes | yes (provider schemas) | source-verified |
| `engine/tick.ts#runTick` | yes | yes | yes | source-verified |
| `engine/observe.ts#buildObservation` | yes | yes | yes | source-verified |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | source-verified |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | source-verified |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes (tick) | source-verified |
| `engine/agronomy.ts#waterStressKyDiagnostics` | yes | yes | yes (observe/views/registry) | source-verified |
| `engine/agronomy.ts#etWaterQualityCounterfactual` | yes | yes | yes (etWaterQualityFactor) | source-verified |
| `engine/weather.ts#cropCoefficient` / `#CROP_COEFFICIENT_STAGE_BANDS` | yes | yes | yes (ET) | source-verified |
| `engine/weather.ts#dailyWeather` | yes | yes | yes | source-verified |
| `engine/weather.ts#weatherYearFor` | yes | yes | **no caller** (F-11) | source-verified |
| `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | yes | yes | yes (dispatch/activation) | source-verified |
| `engine/machinery.ts#headerCoversCrop` | yes | yes | yes (capability verdict) | source-verified |
| `tools/registry-work-order-harvest.ts` `harvestWindowBlock` gate | yes | yes | yes (whole/zone harvest) | source-verified |
| `tools/harvest-gates.ts#harvestWindowBlock` | yes | yes | yes | source-verified |
| `tools/harvest-gates.ts#harvestFrostOutcome` | yes | yes | yes | source-verified |
| `tools/registry/storage.ts#store_root_crop` | yes | — | yes (single entry) | source-verified |
| `tools/registry/storage.ts#configure_root_store` | yes | — | yes (single entry) | source-verified |
| `tools/registry/storage.ts#protect_clamp` | yes | — | yes (`manage_storage` action) | source-verified |

## Source-derived arithmetic (GDD/delay check)

Pure helpers only (`runDayFromCalendarDate`, `dailyWeather`, `gddForDay`), no dispatcher and no model provider. Sugar beet: base 4.4, upper 30, target 1550.

| Planting | Seed | mature 0.95×GDD (run day) | mature 1.0×GDD | delay at Sep 20 window | sugar @ q=0.95, water=0.65 | tare | value factor |
|---|---|---|---|---|---|---|---|
| Apr 10 (run day 41) | `farmbench` | 143 | 147 | 61 | 15.35% | 14.65% | 0.914 |
| Apr 10 | `seed-1` | 144 | 149 | 60 | 15.40% | 14.50% | 0.916 |
| Mar 25 | `farmbench` | 143 | 147 | 61 | — | — | — |
| Apr 30 | `farmbench` | 154 | — | 50 | — | — | — |
| May 15 | `farmbench` | 165 | — | 39 | — | — | — |
| May 30 | `farmbench` | 175 | — | 29 | — | — | — |

`tests/unit/engine/phenology-maturity-sweep.test.ts` records `sugar_beet: 147` maturity and `MATURITY_WINDOW_GAPS.sugar_beet = -57` (committed-artifact), matching the computation.

## Sources read

- `README.md`, `CHANGELOG.md`
- `lat.md/crops.md`, `crop-operations.md`, `land-water.md`, `weather.md`, `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md` (plus the other non-test `lat.md/*.md` files).
- Source: `src/farmbench/catalog/data/crops/sugar_beet.json`, `catalog/data/grain-handling.json`, `catalog/data/equipment.json`, `catalog/data/markets/markets.json`, `catalog/data/products/*.json`, `catalog/crops.ts`, `catalog/schemas.ts`, `catalog/seed-populations.ts`, `engine/timing-curves.ts`, `engine/phenology.ts`, `engine/yield.ts`, `engine/crop-nutrients.ts`, `engine/nutrient-demand.ts`, `engine/crop-quality.ts`, `engine/crop-completion.ts`, `engine/crop-completion-harvest.ts`, `engine/agronomy.ts`, `engine/agronomy-field-weather.ts`, `engine/crop-zones.ts`, `engine/harvest.ts`, `engine/harvest-moisture.ts`, `engine/market-sale-paths.ts`, `engine/markets.ts`, `engine/marketing-contracts.ts`, `engine/elevator.ts`, `engine/storage-logistics.ts`, `engine/soil.ts`, `engine/soil-grading.ts`, `engine/field-history.ts`, `engine/scheduler/machine-capability.ts`, `engine/scheduler/carry-over.ts`, `engine/machinery.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`, `engine/tick.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants*.ts`, `tools/registry.ts`, `tools/registry/observability.ts`, `tools/registry/markets.ts`, `tools/registry/markets-tool-sell-spot.ts`, `tools/registry/markets-specialty.ts`, `tools/registry/storage.ts`, `tools/registry/field-work.ts`, `tools/registry/machinery.ts`, `tools/registry-work-order-harvest.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-order-activation.ts`, `tools/harvest-gates.ts`.
- Tests read (for committed-artifact witness only): `tests/unit/engine/phenology-maturity-sweep.test.ts`.

## Limits

- Runtime behaviour (dispatch acceptance, sealed session state, cash/receivable/NAV posting, terminal state over 365 days, and second-season repeatability) is **not verified**.
- No profitability claim is made. The catalogue 35 t/ac × 4,800¢/t reference is a paper gross and must not be read as realised revenue.
- F-01/F-02/F-03/F-04 are source-derived economic defects; a fixed-seed dispatcher probe would confirm whether they manifest exactly as computed.

## Implementation verification (2026-01-02)

Commands run against the fixed tree (`cwd = /workspace/farmer-bench`):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/crops-sugar-beet-impl.test.ts` | **15 pass, 0 fail** (F-01, F-02, F-03, F-04, F-05, F-06, F-07, F-08, F-09, F-10, F-11, F-12) |
| `bun test tests/unit/entity-readiness/crops-sugar-beet.test.ts` | 14 pass, 3 fail — shared-tree pre-existing drift: SB-02 (`IMPLEMENT_INCOMPATIBLE` vs `CROP_SCOPE_MISMATCH`), SB-04 (`FROST_RISK` vs `PLOW_REQUIRED`), SB-07 (`NO_CONTRACT` vs `OUTSIDE_HARVEST_WINDOW`); not related to these edits |
| `bun test tests/unit/entity-readiness/equipment-beet-defoliator-lifter.test.ts` | 30 pass, 1 fail — BEET-05 new-machine resale drift (another worker's change); BDL-002 / BEET-03 updated for F-07 pass |
| `bun test tests/unit/engine/phenology-maturity-sweep.test.ts` | sugar_beet curve row updated and passing; winter_wheat golden drift is a shared-tree failure |
| `bun test tests/unit/agent-readiness-root-crop-v6.test.ts` | 19 pass, 0 fail |
| `bun test tests/unit/catalog/crop-acceptance.test.ts tests/unit/catalog/crops.test.ts` | 14 pass, 0 fail |
| `bunx biome check <touched files>` | 0 errors (13 pre-existing noShadow/unused-import warnings) |
| scoped `tsc --noEmit` on the touched modules + new test (temp tsconfig, removed afterwards) | 0 errors |
| `bun run types` (whole repo) | environment-limited: exceeded 120 s and was SIGTERMed; scoped check above covers the changed types |

Probe arithmetic recomputed for the new calibration (`maturity-sweep-v1`, base 4.4 / upper 30 °C,
planting midpoint Apr 12): sugar-beet stage curve `[84, 139, 169, 213, 232]`, maturity day 232,
gap +28 vs the Sep 20 (day 204) window open. For `farmbench` seed, an Apr 10 planting matures
Sep 29 and a May 15 planting never reaches 0.95 × 2,800 GDD before Nov 15.

Intentional golden update: `tests/unit/engine/phenology-maturity-sweep.test.ts` sugar_beet GDD
target 1,550 → 2,800 and its golden curve/harvestable/gap rows. No golden hash was regenerated
(`golden:update`, `reference:year`, `api:manifest` were not run).
