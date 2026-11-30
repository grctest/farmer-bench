# Verification — Corn to soybean rotation seam

## Evidence boundary

- Persona context recorded: seed `farmbench-entity-audit-corn-soybean-rotation-seam`, ruleset `standard`, opening scenario `standard`, horizon 365 days. No dispatcher probe (`runtime-probed: NOT RUN`); no `bun test`, check chain or live model provider.
- Direct reads of current `src/farmbench/**`, non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `.cache/**`), root `README.md` and `CHANGELOG.md`; `plans/` and `deferred/` excluded.
- Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: NOT RUN**.
- Previous committed deliverables in this folder were read to preserve finding IDs and suggest probes; each claim was re-derived from current source.

## Source checks performed

- History: `src/farmbench/engine/field-history.ts:17-29,37-62,65-89,107-157,567-601`, `engine/crop-completion.ts:1330`, `engine/crop-completion-harvest.ts:157,181`, `engine/crop-operations.ts:1117`.
- Penalty: `src/farmbench/engine/yield.ts:45-86,326-340`; sole production call site `src/farmbench/engine/crop-completion-harvest.ts:539-543` (three arguments).
- Quality/acceptance: `src/farmbench/engine/crop-quality.ts:606-611,1395-1409,1358-1385`, `engine/field-history.ts#zonedRotationPenaltyFactor`.
- Nutrients: `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`, `engine/nutrient-demand.ts#cropNitrogenFixationFraction:522`, `engine/crop-completion-harvest.ts:544-565`, `engine/crop-zones.ts#legumeNCreditForCrop`.
- Timing/scoring: `engine/timing-curves.ts:906-940,969-979`, `engine/calibrated-finance.ts#RMA_CROP_PROFILES`, `engine/scoring.ts:968`, `engine/state/invariants.ts:115`.
- Design-map context (committed-artifact): `lat.md/plan-prompts.md#Crop entities`, `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/land-water.md#Crop history and rotation`, `lat.md/nutrient-herd-detail.md#Timing and retention`, `lat.md/entity-readiness-implementation.md#Scope of the changes`, root `README.md`/`CHANGELOG.md`.


## Reproducibility boundary

Source-only reasoning can establish a defect, a missing caller, a stale magnitude or an arithmetic impossibility; it cannot establish dispatcher success, a specific seed's profitability, or that a committed artifact still behaves identically. No such claim is made.

## Scope compliance

No source, test, catalog, configuration, prompt, golden/reference artifact or `lat.md/` file was modified. Only `prompt_results/entity-readiness/crops/corn-soybean-rotation-seam/` was rewritten.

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
- `src/farmbench/engine/crop-completion-harvest.ts:548-577`
- `src/farmbench/engine/crop-completion.ts:1376`
- `src/farmbench/engine/field-history.ts:55-62,107-158,567-583`
- `src/farmbench/engine/yield.ts:67,336`

No live model provider, full test suite, or `bun test` run was performed; runtime behaviour is **not re-probed**. Committed artifacts are dated evidence, not proof that today's source behaves identically.