# Verification — Ornamental/sunflower cut flowers

## Evidence boundary

- Persona context recorded: seed `farmbench-entity-audit-ornamental-sunflower`, ruleset `standard`, opening scenario `standard`, horizon 365 days. No dispatcher probe (`runtime-probed: NOT RUN`); no `bun test`, check chain or live model provider.
- Direct reads of current `src/farmbench/**`, non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `.cache/**`), root `README.md` and `CHANGELOG.md`; `plans/` and `deferred/` excluded.
- Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: NOT RUN**.
- Previous committed deliverables in this folder were read to preserve finding IDs and suggest probes; each claim was re-derived from current source.

## Source checks performed

- Catalog/identity: `catalog/schemas.ts:43-71`, `catalog/data/crops/sunflower_flowers.json`, `catalog/data/crops/sunflower.json`, `catalog/data/grain-handling.json#sunflower_flowers/#sunflower`, `catalog/seed-populations.ts:84,89-98,173-177`, `catalog/data/equipment.json:741-770`.
- Contract/quality/pollination: `engine/flower-contract.ts:16-185`, `engine/flower-quality.ts:53-215`, `engine/bees.ts:491-545`, `engine/agronomy-field-weather.ts#canonicalPollinationFactor`, `engine/crop-completion-harvest.ts:1004,1047`, `engine/crop-quality.ts:1298-1312,1358-1385`.
- Execution/cooling/sale: `engine/crop-completion.ts:1190-1417`, `engine/market-sale-paths.ts:25-71,205-290`, `engine/markets.ts#sellSpotLot`, `tools/registry/market-channels.ts`, `tools/registry/storage.ts:1518,1537,1043-1143`, `engine/infrastructure-assets.ts:137,305,379,423`, `engine/value-added-processing.ts:155-182,218-219`.
- Observation/invariants: `tools/registry/observability.ts:441,635,877,1480`, `engine/observe.ts:2702`, `engine/scoring.ts:968`, `engine/state/invariants.ts:115`.
- Design-map context (committed-artifact): `lat.md/flowers.md`, `lat.md/crops.md`, `lat.md/catalog.md`, `lat.md/catalog-domains.md`, `lat.md/marketing-channels.md`, `lat.md/agent-readiness.md`, `lat.md/tool-catalog.md`, `lat.md/navigation.md`, root `README.md`/`CHANGELOG.md`.


## Reproducibility boundary

Source-only reasoning can establish a defect, a missing caller, a stale magnitude or an arithmetic impossibility; it cannot establish dispatcher success, a specific seed's profitability, or that a committed artifact still behaves identically. No such claim is made.

## Scope compliance

No source, test, catalog, configuration, prompt, golden/reference artifact or `lat.md/` file was modified. Only `prompt_results/entity-readiness/crops/ornamental-sunflower/` was rewritten.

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
- `src/farmbench/engine/crop-completion.ts:1288-1327`
- `src/farmbench/engine/value-added-processing.ts:160-186,263-274`
- `src/farmbench/tools/registry/observability.ts:636-665`

No live model provider, full test suite, or `bun test` run was performed; runtime behaviour is **not re-probed**. Committed artifacts are dated evidence, not proof that today's source behaves identically.