# Verification — `corn_early`

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. **No runtime probe was executed**; no test, lint, typecheck, full check chain, or live model provider was run.

## Run identity

Seed `1`; ruleset `standard`; opening scenario default; observability `full`; detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days (730 for year-boundary claims).

## Source symbol anchors (49 checked, 0 missing, all exported)

| Anchor | File | Symbol | Exported |
|---|---|---|---|
| `loadCropCatalog` | `src/farmbench/catalog/crops.ts` | yes | yes |
| `CROP_IDS` | `src/farmbench/catalog/schemas.ts` | yes | yes |
| `seedPopulationForCrop` | `src/farmbench/catalog/seed-populations.ts` | yes | yes |
| `VARIETIES` | `src/farmbench/engine/varieties.ts` | yes | yes |
| `SPECIALTY_PROGRAMME_TERMS` | `src/farmbench/engine/specialty-contracts.ts` | yes | yes |
| `createCropStand` | `src/farmbench/engine/phenology.ts` | yes | yes |
| `stageForGdd` | `src/farmbench/engine/phenology.ts` | yes | yes |
| `stageForStandGdd` | `src/farmbench/engine/phenology.ts` | yes | yes |
| `solarGddModifier` | `src/farmbench/engine/phenology.ts` | yes | yes |
| `VERNALIZATION_REQUIRED_CHILLING_HOURS` | `src/farmbench/engine/phenology.ts` | yes | yes |
| `PLANTING_SLOPES` | `src/farmbench/engine/timing-curves.ts` | yes | yes |
| `plantingDateYieldFactor` | `src/farmbench/engine/timing-curves.ts` | yes | yes |
| `soilTemperatureGate` | `src/farmbench/engine/timing-curves.ts` | yes | yes |
| `FINAL_PLANTING_DAYS` | `src/farmbench/engine/timing-curves.ts` | yes | yes |
| `FINAL_PLANTING_VOID_FACTOR` | `src/farmbench/engine/timing-curves.ts` | yes | yes |
| `crustingEmergenceLossFraction` | `src/farmbench/engine/timing-curves.ts` | yes | yes |
| `replantTriggered` | `src/farmbench/engine/timing-curves.ts` | yes | yes |
| `floweringHeatYieldFactor` | `src/farmbench/engine/timing-curves.ts` | yes | yes |
| `WATER_STRESS_KY` | `src/farmbench/engine/yield.ts` | yes | yes |
| `waterStressFactor` | `src/farmbench/engine/yield.ts` | yes | yes |
| `nitrogenStressFactor` | `src/farmbench/engine/yield.ts` | yes | yes |
| `applyCropNutrientUptake` | `src/farmbench/engine/crop-nutrients.ts` | yes | yes |
| `cumulativeBetaUptake` | `src/farmbench/engine/nutrient-demand.ts` | yes | yes |
| `harvestToInventory` | `src/farmbench/engine/harvest.ts` | yes | yes |
| `combineLossFromSettings` | `src/farmbench/engine/harvest.ts` | yes | yes |
| `estimateFieldHarvestMoisturePct` | `src/farmbench/engine/harvest-moisture.ts` | yes | yes |
| `estimateDrying` | `src/farmbench/engine/drying.ts` | yes | yes |
| `safeStorageMoisture` | `src/farmbench/engine/drying.ts` | yes | yes |
| `mycotoxinRiskIndex` | `src/farmbench/engine/drying.ts` | yes | yes |
| `grainGradeAfterDrying` | `src/farmbench/engine/crop-quality.ts` | yes | yes |
| `grainGradeAfterStorageDays` | `src/farmbench/engine/crop-quality.ts` | yes | yes |
| `binMixingSpoilageShare` | `src/farmbench/engine/storage-logistics.ts` | yes | yes |
| `siloHeatingRisk` | `src/farmbench/engine/storage-logistics.ts` | yes | yes |
| `advanceWetHoldingClocks` | `src/farmbench/engine/storage-logistics.ts` | yes | yes |
| `specialtyCropEconomicsBand` | `src/farmbench/engine/crop-quality.ts` | yes | yes |
| `settledLotPriceCents` | `src/farmbench/engine/market-sale-paths.ts` | yes | yes |
| `buildSettlementTicket` | `src/farmbench/engine/elevator.ts` | yes | yes |
| `exportToolSchemas` | `src/farmbench/tools/registry.ts` | yes | yes |
| `buildObservation` | `src/farmbench/engine/observe.ts` | yes | yes |
| `runTick` | `src/farmbench/engine/tick.ts` | yes | yes |
| `postLedgerEntry` | `src/farmbench/engine/ledger.ts` | yes | yes |
| `scoreFarmRun` | `src/farmbench/engine/scoring.ts` | yes | yes |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts` | yes | yes |
| `waterStressKyDiagnostics` | `src/farmbench/engine/agronomy.ts` | yes | yes |
| `etWaterQualityCounterfactual` | `src/farmbench/engine/agronomy.ts` | yes | yes |
| `cropCoefficient` | `src/farmbench/engine/weather.ts` | yes | yes |
| `CROP_COEFFICIENT_STAGE_BANDS` | `src/farmbench/engine/weather.ts` | yes | yes |
| `dailyWeather` | `src/farmbench/engine/weather.ts` | yes | yes |
| `weatherYearFor` | `src/farmbench/engine/weather.ts` | yes | yes (no caller — F-09) |

## `corn_early` catalog and alias checks

| Check | Result | Evidence |
|---|---|---|
| Catalog id `corn_early`, name `Corn (early hybrid)` | confirmed in `catalog/data/crops/corn_early.json`, loaded via `loadCropCatalog` / `findCropDefinition` | committed-artifact + source-verified |
| `CROP_IDS` includes `corn_early` | confirmed (`catalog/schemas.ts:46`) | source-verified |
| GDD 10/30 °C, 1,250 °C-days, no vernalization | confirmed (`corn_early.json`); distinct from `corn` 1,425 | committed-artifact |
| Planting Apr 10–May 25, optimal Apr 15–May 5 | confirmed (`corn_early.json`); `CALIBRATED_PLANTING_WINDOWS.corn_early` 105–125 | committed-artifact + source-verified |
| Harvest Sep 5–Oct 15 | confirmed (`corn_early.json`); distinct from `corn` Sep 20–Nov 10 | committed-artifact |
| Yield ceiling 195 bu/ac, base price 460¢/bu, nitrogen reference 150 lb/ac | confirmed (`corn_early.json`); `corn` is 220 bu/ac / 148 lb/ac | committed-artifact |
| Seed rate 33,500 seeds/ac, final stand 0.955 | confirmed; `seedPopulationForCrop` returns planted 33,500 / final 31,992.5 | committed-artifact + source-verified |
| `varietiesForCrop('corn_early')` exposes `corn_early_95rm` | confirmed (`engine/varieties.ts`, `catalog/varieties.ts` filter); engine GDD 1,150, yield 0.96, disease 0.55, cost 9,408¢/ac | source-verified |
| `SEED_BUSHEL_CROP.corn_early = 'corn'` | confirmed (`seed-populations.ts:93`) | source-verified |
| `waterStressCropIdFor('corn_early') = 'corn'` | confirmed (`yield.ts:233`) | source-verified |
| `grainHandlingCropIdFor('corn_early') = 'corn'` | confirmed (`drying.ts:429`); harvested/dried/stored lots use the 56 lb/bu corn profile | source-verified |
| Identity not collapsed for GDD/ceiling | confirmed: catalog GDD 1,250, ceiling 195, harvest window and base price read from the `corn_early` row | source-verified |
| `ip_corn` approved SKU | `SPECIALTY_PROGRAMME_TERMS.ip_corn.approvedSkuIds = ['seed-corn']`; `isApprovedSeedSku` maps `seed-corn_early → seed-corn`; `specialtyIdentityGates` blocks a `corn_early` variety unless off-type ≤ tolerance | source-verified |
| Specialty spread | `SPECIALTY_BAND_SPREAD.corn_early = {yieldSpread: 0.12, costSpread: 0.08}` | source-verified |
| `get_crop_guide` handling profile | **null for `corn_early`** (exact `crop_id` match) — F-03 | source-verified |
| `get_crop_guide` / `get_field_status` exposure | window, stages, GDD target, varieties, finalPlantingDay, predictedFloweringDay and frostEscape are published | source-verified |
| `MULCH_BONUS_CROPS` includes `corn_early` | confirmed (`timing-curves.ts:1141`) | source-verified |
| Rotation interval 1 | confirmed (`ROTATION_INTERVAL_YEARS.corn_early = 1`) | source-verified |
| Continuous-corn penalty | `consecutiveCornSeasons` counts both `corn` and `corn_early`; `continuousCornFactorForHistory` applies 5–15% | source-verified |
| RMA profile | provisional `corn_early` profile exists, day 155, APH 187.2 — contradicts "non-RMA" — F-05 | source-verified |
| `REPLANT_TRIGGERS` includes `corn_early` | **no** — F-01 | source-verified |
| `UNHARVESTED_HISTORY_MARKERS` includes `corn_early` | **no** — F-02 | source-verified |
| `weatherYearFor` caller | **none** — F-09 | source-verified |

## `lat.md` references (16 named docs, all resolved)

`crops.md`, `crop-operations.md`, `catalog.md`, `catalog-domains.md`, `land-water.md`, `weather.md`, `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md` all present; root `README.md` and `CHANGELOG.md` read.

## Source files searched

`src/farmbench/catalog/*`, `src/farmbench/engine/*`, `src/farmbench/tools/registry/*`, `src/farmbench/tools/registry.ts`, `src/farmbench/runner/*` (for `corn_early` occurrences and alias call sites). All prompt-cited files exist.

## Summary

- Prompt source anchors checked: **49**, missing **0**, unexported **0**.
- Zero-caller anchor: **1** (`weatherYearFor`, F-09).
- Open findings: F-01 (High), F-02/F-03 (Medium), F-04–F-09 (Low).
- Runtime behaviour: **not re-probed**; no claim of runtime success is made.

## Implementation verification (2026-01-01)

Static re-verification is unchanged; the commands below were run against the
fixed tree on 2026-01-01 (narrow scope only, per the implementation task).

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/crops-corn-early-report.test.ts` | 16 pass, 0 fail (new regression file for F-01..F-08) |
| `bun test tests/unit/engine/calibrated-agronomy.test.ts tests/unit/engine/canola-entity-audit.test.ts` | 25 pass, 1 fail — pre-existing `planting soil-temperature gates` assertion (`spring_grain` expects 3, table publishes 4); unrelated to this work and already noted by the corn report |
| `bun test tests/unit/entity-readiness/crops-alfalfa.test.ts tests/unit/entity-readiness/crops-corn.test.ts` | 44 pass, 0 fail (guide handling-profile parity for `alfalfa` hay and `corn`) |
| `bun test tests/unit/agent-readiness-v6-seedbed-plant-population-farmer.test.ts tests/unit/agent-readiness-v6-planting-window-farmer.test.ts` | 17 pass, 0 fail (`get_replant_advice` unchanged for existing crops) |
| `bunx biome check src/farmbench/engine/timing-curves.ts src/farmbench/engine/field-history.ts src/farmbench/catalog/economics.ts src/farmbench/tools/registry/observability.ts tests/unit/entity-readiness/crops-corn-early-report.test.ts` | 0 errors, 5 pre-existing warnings (`noShadow` in `observability.ts`, unchanged) |
| `bun run lat check` | 316 pre-existing repo-wide errors; 0 from this change (the new `lat.md/crops.md` sentences and the new `unit-entity-readiness#crops-corn-early-report` section resolve their links) |
| `rg -n "weatherYearFor" src tests lat.md` | no matches — the dead export is gone (F-09) |

Files changed by the implementation:

- `src/farmbench/engine/timing-curves.ts` (F-01 `REPLANT_TRIGGERS.corn_early`, F-04 `CALIBRATED_PLANTING_WINDOWS.corn_early.lateTiers`)
- `src/farmbench/engine/field-history.ts` (F-02 `UNHARVESTED_HISTORY_MARKERS.corn_early`)
- `src/farmbench/tools/registry/observability.ts` (F-03 guide handling-profile alias)
- `src/farmbench/catalog/economics.ts` (F-06 `provenanceConfidenceFor`, `provenanceGaps` reads it)
- `src/farmbench/catalog/data/varieties/varieties.json` (F-07 `corn_full_110rm` disease resistance 45 → 60)
- `lat.md/crops.md`, `lat.md/tests/unit-entity-readiness.md` (F-02/F-04/F-08 documentation and the new test anchor)
- `tests/unit/entity-readiness/crops-corn-early-report.test.ts` (new, 16 tests)

No golden/reference artifact was regenerated or recomputed. No finding is left
partially implemented: F-01..F-09 are either implemented and verified above or
(F-05) resolved by documenting the RMA profile as the single authority rather
than reverting a prior audit fix.
