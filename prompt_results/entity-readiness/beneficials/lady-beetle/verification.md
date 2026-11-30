# Verification — Lady beetle (`lady_beetle`)

## Method

Direct reads of current `src/` and non-test `lat.md/`. No `bun test`, full check chain, live provider, or dispatcher probe (none authorized). Source findings formed before consulting prior reports.

## Evidence classification

| Class | Used for |
| --- | --- |
| source-verified | All 8 stage gates, all 4 current findings, all resolved items |
| committed-artifact | `CHANGELOG.md` remediation entry; provisional/source register rows |
| runtime-probed | None — runtime **not re-probed** |
| historical | Prior claims that no longer reproduce (resolved section only) |

## Cross-checks performed

- Profile (25–32): efficacy 0.35, 1,800¢/acre, 30 days, `['soybean_aphid']` confirmed → B-F1.
- `releaseBeneficials` cost math, cap, dated record, lot handling (119–206) confirmed.
- Live settlement path traced: `fieldPestSuppression` (440–452) → `cropRelevantBeneficialSuppression` (320–342) → `beneficialSuppression` (345–368) → `fieldPestQuality` (586–587, 1148). Stale "dead path" claim refuted.
- `beneficialFieldFactor` live in scouting (`field-work.ts:511`) and result view (260).
- `MIN_SUPPRESSION` private (66) → B-F3; `lat.md` line 55 → B-F4; handler drops `lotId` → B-F2.
- `activeBeneficialReleaseView` caller (`observe-alerts.ts:2079`) confirmed.

## Gate summary

Exposed/Reachable/Executed/Effective/Observable/Settled/Repeatable: Pass with B-F1–B-F4 caveats. Economics: not verifiable.

## Bottom line

Technical support: **yes**, with four Low gaps. Economic viability: **not verifiable**. Overall verdict: **Partially functional**.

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
- `src/farmbench/engine/beneficials.ts:24-57 (BENEFICIAL_PROFILES), :63-66 (caps/floor), :119-206 (releaseBeneficials), :221-229 (beneficialProvenanceId), :235-368 (views/suppression)`
- `src/farmbench/tools/registry/field-work.ts:1440-1514 (release_beneficials), :755-774 (scout_field)`
- src/farmbench/catalog/ (grep: no `beneficial:` product row in products data)

No live model provider, full test suite, or `bun test` run was performed; runtime behaviour is **not re-probed**. Committed artifacts are dated evidence, not proof that today's source behaves identically.