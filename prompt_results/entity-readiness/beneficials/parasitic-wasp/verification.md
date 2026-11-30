# Verification — `parasitic_wasp` (re-run)

Fixed seed `rerun-b013-fixed-seed` (recorded only; no public-dispatcher probe, `bun test`, full check chain or live model provider), ruleset `standard` (`catalog/data/run-modes/modes.json`), opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days (yearIndex 0, days 1–365). Source-first; prior reports used only for finding-ID continuity.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

## What was re-derived from current source

- `beneficials.ts:41-48`: profile identity, efficacy, price basis, persistence and target.
- `beneficials.ts:63,66,119-206,221-229,235-264,268-288,320-368`: cap, floor, release handler, provenance, view and all suppression helpers with their callers (grep across `src/`).
- `field-work.ts:480-695,1340-1391`, `registry.ts:339-342`, `dispatcher.ts:901`: single registration, required args, handler payload.
- `agronomy.ts:440-452,557-587,1120-1165`: live settlement seam reaching `fieldPestQuality`.
- `observe.ts:299-308,2906-2912`, `observe-alerts.ts:1965,2076-2079`: catalogue and active-release projections.
- `tick.ts:80-106`, `invariants-extra.ts:402-429,1911-1916`: tick and invariant survival.
- `catalog/provisional.ts`, `catalog/source-register.ts`, `catalog/data/parcels.json`: committed-artifact rows (provisional.ts:865; source-register.ts:1406).

## Prior findings checked and removed / reclassified

- Stale "read-only helper" claim: resolved (live settlement seam source-verified).
- Stale "0.4 is a cap" claim: resolved (Math.max floor).
- Stale flat-price High: reclassified Low (per-acre basis published).
- All eight prior IDs re-checked; BEN-02/03/04/05/06/07/09/01 reproduce, BEN-10 added from current no-dedupe path.

## Limitations

No fixed-seed dispatcher probe was authorized, so no tool success path, rejection path or 365-day terminal state was executed; runtime is **not re-probed**.
Source arithmetic (40 acres × 2,600¢/acre = 104,000¢, factor max(0.4, 1−0.40) = 0.600) proves only the price/factor computation, not that a seeded run reaches or profits from the release.
A control field with no release is supported by per-field `beneficials` state, but no paired seeded comparison was run.
Committed artifacts are dated evidence; they do not prove today's source behaves identically.

Every material claim in this folder is tagged with the evidence class above. No runtime behavior is claimed as re-probed; committed artifacts are dated evidence only.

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