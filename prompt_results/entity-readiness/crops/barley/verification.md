# Verification — Barley (spring type)

## Evidence boundary

- Fixed persona context: seed `farmbench-entity-audit-barley`, ruleset `standard`, opening scenario `standard`, horizon 365 days (one crop year). This is the recorded audit context, not a run result.
- Direct reads only of current `src/farmbench/**`, current non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md`. `plans/`, `deferred/` and prior audit folders were not used to establish current status.
- `bun test`, the full check chain and any live model provider were **not** run. No fixed-seed public-dispatcher probe was run (no operator authorization). All dispatcher-path statements are therefore `runtime-probed: NOT RUN`; the audit claims only what source proves.
- The previous committed deliverables in this folder are dated evidence (`committed-artifact`, 2026-11-28). They were read to preserve finding IDs and suggest probes; every claim was re-derived from current source before being restated.
- Labels used: **source-verified** (current tree), **committed-artifact** (dated prior artifact/design doc), **runtime-probed** (not run), **historical** (stale prompt/design claim retained deliberately).

## Source checks performed

- Catalog and identity: `src/farmbench/catalog/schemas.ts:43-61` (`CROP_IDS`), `src/farmbench/catalog/data/crops/barley.json`, `src/farmbench/catalog/data/grain-handling.json` (barley profile), `src/farmbench/engine/specialty-contracts.ts:689` (`malting_barley`).
- Timing and grading: `src/farmbench/engine/timing-curves.ts:320-400,906-940,991-1066`, `src/farmbench/engine/crop-nutrients.ts:127`, `src/farmbench/engine/crop-quality.ts:1535,1561-1610,1358-1385`.
- Execution and settlement: `src/farmbench/engine/crop-completion-harvest.ts:283-311,539-543,683-700,1037-1140`, `src/farmbench/engine/market-sale-paths.ts:205-290`, `src/farmbench/engine/grade-discounts.ts`.
- Observation and invariants: `src/farmbench/tools/registry/observability.ts:441,635-651,1480`, `src/farmbench/engine/observe.ts:2702`, `src/farmbench/engine/scoring.ts:968`, `src/farmbench/engine/state/invariants.ts:115`.
- Design-map context (committed-artifact): `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, root `README.md`/`CHANGELOG.md`.




## Reproducibility boundary

A source-only audit can establish a defect, a missing caller, a stale magnitude or an arithmetic impossibility (for example a window outside the 365-day horizon). It cannot establish that a dispatcher path succeeds, that a specific seed is profitable, or that the current tree still behaves as a committed artifact did. No such claim is made here.

## Scope compliance

No source, test, catalog, configuration, prompt, golden/reference artifact or `lat.md/` file was modified. Only this entity's `prompt_results/entity-readiness/crops/barley/` folder was rewritten.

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
- `src/farmbench/engine/timing-curves.ts:347-353`
- `src/farmbench/engine/crop-nutrients.ts:132`
- `src/farmbench/engine/crop-operations.ts:1787-1803`
- `src/farmbench/engine/crop-completion-harvest.ts:300-320`

No live model provider, full test suite, or `bun test` run was performed; runtime behaviour is **not re-probed**. Committed artifacts are dated evidence, not proof that today's source behaves identically.