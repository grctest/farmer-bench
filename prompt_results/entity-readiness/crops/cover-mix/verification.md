# Verification — Cover crop mixes

## Evidence boundary

- Persona context recorded: seed `farmbench-entity-audit-cover-mix`, ruleset `standard`, opening scenario `standard`, horizon 365 days. No dispatcher probe (`runtime-probed: NOT RUN`); no `bun test`, check chain or live model provider.
- Direct reads of current `src/farmbench/**`, non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `.cache/**`), root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` excluded as current status.
- Labels: **source-verified**, **committed-artifact** (prior deliverable/design map), **historical** (stale prompt claim), **runtime-probed: NOT RUN**.
- Previous committed deliverables in this folder were read to preserve finding IDs and suggest probes; each claim was re-derived from current source before being restated.

## Source checks performed

- Catalog: `catalog/data/crops/cover_mix.json`, `catalog/seed-populations.ts:74-76,127-131`, `catalog/data/grain-handling.json#cover_mix`, `catalog/data/markets/markets.json:3-88`, `catalog/schemas.ts:43-61`.
- Seams: `engine/crop-operations.ts:1019-1185,1233`, `engine/intercropping.ts#INTERCROP_PROFILES/#grazeCoverCrop/#terminateIntercrop`, `tools/registry/intercropping.ts:26-121`, `engine/soil.ts#coverCropNitrogenCredit`, `engine/crop-quality.ts:606-611,1395-1406`.
- Timing and sale refusal: `engine/timing-curves.ts:127-136,906-940`, `engine/harvest.ts#harvestToInventory:548-555`, `engine/market-sale-paths.ts#settledLotPriceCents:205-290`, `engine/markets.ts:537-539`.
- Observation/invariants: `engine/observe.ts:2702`, `tools/registry/observability.ts:441,1480`, `engine/scoring.ts:875,968`, `engine/state/invariants.ts:115`.
- Design-map context (committed-artifact): `lat.md/crops.md` (Intercropping, Tillage), `lat.md/crop-operations.md`, `lat.md/plan-prompts.md`, `lat.md/agent-readiness.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/navigation.md`, root `README.md`/`CHANGELOG.md`.


## Reproducibility boundary

Source-only reasoning can establish a defect, a missing caller, a stale magnitude or an arithmetic impossibility. It cannot establish dispatcher success, a specific seed's profitability, or that a committed artifact still behaves identically. No such claim is made.

## Scope compliance

No source, test, catalog, configuration, prompt, golden/reference artifact or `lat.md/` file was modified. Only `prompt_results/entity-readiness/crops/cover-mix/` was rewritten.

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
- `src/farmbench/tools/registry/intercropping.ts:49-54,89`
- `src/farmbench/engine/crop-operations.ts:1120,1146,1178`
- src/farmbench/engine/crop-completion.ts:1376 (`withFieldHistoryOncePerCropYear` caller)
- `src/farmbench/catalog/data/crops/cover_mix.json:5`
- `src/farmbench/catalog/data/markets/markets.json:23,77`

No live model provider, full test suite, or `bun test` run was performed; runtime behaviour is **not re-probed**. Committed artifacts are dated evidence, not proof that today's source behaves identically.