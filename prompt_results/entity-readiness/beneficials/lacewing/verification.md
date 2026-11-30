# Verification — Lacewing (`lacewing`)

## Method

Direct reads of current `src/` and non-test `lat.md/`. No `bun test`, full check chain, live provider, or dispatcher probe (none authorized). Findings re-derived from source first.

## Evidence classification

| Class | Used for |
| --- | --- |
| source-verified | All 8 stage gates, all 8 current findings, all resolved/reclassified items |
| committed-artifact | `CHANGELOG.md`; provisional/source-register rows backing efficacy bands |
| runtime-probed | None — runtime **not re-probed** |
| historical | Prior claims that no longer reproduce (resolved section only) |

## Cross-checks performed

- Profile (33–40): efficacy 0.3, 2,200¢/acre, 35 days, `['soybean_aphid','corn_rootworm']`.
- `releaseBeneficials` (119–206) charge/cap/record/lot handling confirmed; tool drops `lotId` (`field-work.ts:1348–1364`), schema row parsed (no `lotId`), no `beneficial:*` product in catalog → BEN-02.
- Live settlement path traced to `fieldPestQuality` (1148); stale "dead path" claim refuted.
- `beneficialProvenanceId` no callers (grep) → BEN-07; `lat.md:55` → BEN-05.
- `scout_field` result lacks `beneficialReleases` (645–692) while `observe-alerts.ts:2079` adds it → BEN-04.
- `MIN_SUPPRESSION` private (66) → BEN-03; description/result mismatch → BEN-09; per-acre basis disclosed in `observe.ts:304` → BEN-01 reclassified Low.

## Gate summary

Exposed/Reachable/Executed/Effective/Observable/Settled: Pass with BEN-02/04/07 caveats. Repeatable: Pass with BEN-06 caveat. Economics: not verifiable.

## Bottom line

Technical support: **partial** (BEN-02 High, two Mediums, five Lows). Economic viability: **not verifiable**. Overall verdict: **Partially functional**.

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
- `src/farmbench/engine/beneficials.ts:24-57, :63-66, :119-206, :221-368`
- `src/farmbench/tools/registry/field-work.ts:1440-1514, :755-774`
- src/farmbench/catalog/ (grep: no `beneficial:` product row)
- src/farmbench/engine/state/invariants-extra.ts:1912 (`beneficial:` lot validation)

No live model provider, full test suite, or `bun test` run was performed; runtime behaviour is **not re-probed**. Committed artifacts are dated evidence, not proof that today's source behaves identically.