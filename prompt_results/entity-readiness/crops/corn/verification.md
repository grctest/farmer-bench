# Verification — corn (field) (re-run 3)

## Method

Source-first re-audit of the single `corn` crop. Design intent from non-test `lat.md/*.md` plus root `README.md`/`CHANGELOG.md`; reality re-derived by direct reads of current `src/` following `TOOL_REGISTRY` → schema export → availability → dispatcher → handler → engine mutation → observation → ledger/scoring → invariants. No `bun test`, full check chain, live provider, or fixed-seed dispatcher probe was run.

## Evidence legend

- **source-verified** — direct read of current symbol and line.
- **source-derived** — arithmetic/control-flow consequence of source, not executed.
- **committed-artifact** — dated file; not proof of today's behavior.
- **historical** — prior-report pointer only.
- **runtime-probed** — fixed-seed dispatcher probe. None run.

## Claim verification results

| Claim | Source symbol / citation | Evidence class | Result |
|---|---|---|---|
| `corn` catalog identity and distinctness | `catalog/crops.ts#loadCropCatalog`; `schemas.ts#CROP_IDS`; `seed-populations.ts#seedPopulationForCrop`; `varieties.ts#varietiesForCrop` | source-verified | Confirmed |
| `storage_sensitive` flag reaches engine mirror | `catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS:250-261`; validation `:133-140`; consumers `crop-quality.ts:1201,1227`, `market-system.ts:132,424` | source-verified | Confirmed — CR-01 FIXED |
| Legacy stress helpers advisory-only | `yield.ts#waterStressFactor:89,175`; `timing-curves.ts#lodgingLossFactor:694`; `validity/metamorphic.ts:120` | source-verified | Confirmed — CR-03 open |
| Low-confidence provenance | `catalog/data/crops/corn.json:73-102` (estimate / fs25_reference, `confidence:low`) | source-verified | Confirmed — CR-08 open |
| Planting/crusting/replant/heat curves live | `timing-curves.ts#PLANTING_SLOPES:36`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#floweringHeatYieldFactor` | source-verified | Confirmed |
| Soil/water/nutrient math live | `yield.ts#WATER_STRESS_KY#continuousCornYieldFactor`; `crop-nutrients.ts#applyCropNutrientUptake`; `nutrient-demand.ts#cumulativeBetaUptake`; `fertilizer.ts#fertilizerNutrientApplication` | source-verified | Confirmed |
| Harvest/moisture/grade/storage math live | `harvest.ts#harvestToInventory#combineLossFromSettings`; `harvest-moisture.ts#estimateFieldHarvestMoisturePct`; `drying.ts#estimateDrying#mycotoxinRiskIndex`; `crop-quality.ts#grainGradeAfterStorageDays`; `storage-logistics.ts#binMixingSpoilageShare#siloHeatingRisk` | source-verified | Confirmed |
| Every sale outlet pays settled truth | `market-sale-paths.ts#settledLotPriceCents:205`; `sell-spot`, `elevator.ts#buildSettlementTicket`, `specialty-contracts.ts#identityPreservedSettlementCents` | source-verified | Confirmed fixed |
| Invariants across tick/year | `tick.ts#runTick:80` → `state/invariants.ts#assertStateInvariants:106` | source-verified | Confirmed |

## Changes from prior audit

- **CR-01 resolved**: `STORAGE_SENSITIVE_CROP_IDS` now includes `corn` and catalog loading enforces the mirror; the High finding no longer reproduces and is retained as a now-fixed item.
- **No regressions** found in the remaining mechanics on the current tree.
- **CR-03 and CR-08 re-confirmed** as Low findings.

## Runtime and economics

No dispatcher probe was authorized or run. All magnitudes are state-derived; a fixed-seed 365-day corn P&L across seed/N/P/K/fuel/drying/freight/insurance/grade is required to establish economic viability, which remains **Not verifiable**.

## Renewal verification

Renewed 2026-11-30 by source reads only. Exact source reads used:

- `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics:166 / #etWaterQualityCounterfactual:179 (callers observe-alerts.ts:1087, observe-views.ts:1950, observability.ts:868)`
- `src/farmbench/engine/weather.ts#dailyWeather:331 / #weatherYearFor:1478 / #CROP_COEFFICIENT_STAGE_BANDS:1499 / #cropCoefficient:1508`
- `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS:134 / #stageForStandGdd:563 / #solarGddModifier:1061`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:206-289`
- `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES:37-163 / #FINAL_PLANTING_DAYS:952-961 / #MULCH_BONUS_CROPS:1087-1095 / #CONTRACT_DISCOUNTED_CROPS:1012-1037`
- `src/farmbench/engine/yield.ts#waterStressFactor:89 / #WATER_STRESS_KY:190-214 / #waterStressCropIdFor:217 / #continuousCornYieldFactor:336`
- `src/farmbench/engine/crop-quality.ts#grainMoistureBandsForCrop:1812-1813 (now admits oilseed) / #rotationQualityCreditEligibleSuccessor:607`
- `src/farmbench/engine/agronomy.ts#fieldPestSuppression:509 / beneficials.ts#cropRelevantBeneficialSuppression:320 / #beneficialSuppression:345`
- `src/farmbench/engine/observe-alerts.ts:1087,2224 / tools/registry/observability.ts:636-665,868 / tools/registry/field-work.ts:755-774,1440-1514`
- `src/farmbench/catalog/data/crops/corn.json:48-102`

No live model provider, full test suite, or `bun test` run was performed; runtime behaviour is **not re-probed**. Committed artifacts are dated evidence, not proof that today's source behaves identically.