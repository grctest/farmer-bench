# Verification — Alfalfa (perennial forage)

## Evidence boundary

- Persona context recorded: seed `farmbench-entity-audit-alfalfa`, ruleset `standard`, opening scenario `standard`, horizon 365 days. No dispatcher probe was run (`runtime-probed: NOT RUN`); no `bun test`, full check chain or live model provider.
- Direct reads of current `src/farmbench/**`, non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `.cache/**`), root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish current status.
- Labels: **source-verified** (current tree), **committed-artifact** (prior deliverable/design map), **historical** (stale prompt claim), **runtime-probed: NOT RUN**.
- The previous committed deliverables in this folder (2026-11-28) were read to preserve IDs and suggest probes; each claim was re-derived from current source.

## Source checks performed

- Catalog: `catalog/data/crops/alfalfa.json`, `catalog/data/grain-handling.json#alfalfa`, `catalog/seed-populations.ts:69,106-110`, `catalog/schemas.ts:43-61`.
- Quality/timing: `engine/crop-quality.ts:513-560,606-611,857-885,1358-1409`, `engine/timing-curves.ts:120-130,906-940`, `engine/field-history.ts:107-157`.
- Forage seam and settlement: `engine/forage.ts:113-119,408-540,630-810`, `tools/registry-work-order-forage.ts`, `engine/crop-completion.ts:900-905`, `engine/crop-completion-harvest.ts:155-179`, `engine/harvest.ts#harvestToInventory`, `engine/market-sale-paths.ts:205-290`, `engine/grade-discounts.ts`.
- Observation/invariants: `tools/registry/observability.ts:441,866-882,1480`, `engine/observe.ts:2702`, `engine/scoring.ts:968`, `engine/state/invariants.ts:115`.
- Design-map context (committed-artifact): `lat.md/crops.md` (Forage enterprise), `lat.md/crop-operations.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, root `README.md`/`CHANGELOG.md`.


## Reproducibility boundary

Source-only reasoning can establish a defect, a missing caller, a stale magnitude or an arithmetic impossibility; it cannot establish dispatcher success, a specific seed's profitability, or that a committed artifact still behaves identically. None of those claims is made.

## Scope compliance

No source, test, catalog, configuration, prompt, golden/reference artifact or `lat.md/` file was modified. Only `prompt_results/entity-readiness/crops/alfalfa/` was rewritten.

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
- `src/farmbench/engine/crop-quality.ts:566-568,582,890-892`
- `src/farmbench/catalog/data/crops/alfalfa.json:45-47`
- `src/farmbench/engine/forage.ts:118,647-648`
- `src/farmbench/engine/timing-curves.ts:927-942`

No live model provider, full test suite, or `bun test` run was performed; runtime behaviour is **not re-probed**. Committed artifacts are dated evidence, not proof that today's source behaves identically.