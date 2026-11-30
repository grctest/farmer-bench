# Verification — corn early hybrid (re-run 3)

## Method

Source-first re-audit of the single `corn_early` crop. Design intent from non-test `lat.md/*.md` plus root `README.md`/`CHANGELOG.md`; reality re-derived by direct reads of current `src/` following `TOOL_REGISTRY` → schema export → availability → dispatcher → handler → engine mutation → observation → ledger/scoring → invariants. No `bun test`, full check chain, live provider, or fixed-seed dispatcher probe was run.

## Evidence legend

- **source-verified** — direct read of current symbol and line.
- **source-derived** — arithmetic/control-flow consequence of source, not executed.
- **committed-artifact** — dated file; not proof of today's behavior.
- **historical** — prior-report pointer only.
- **runtime-probed** — fixed-seed dispatcher probe. None run.

## Claim verification results

| Claim | Source symbol / citation | Evidence class | Result |
|---|---|---|---|
| `corn_early` catalog identity 1,250 GDD / 195 bu/ac / Apr 10–May 25 / Sep 5–Oct 15 | `catalog/data/crops/corn_early.json:1-72` | source-verified | Confirmed |
| `corn_early_95rm` distinct SKU, −3 RM / 0.96 / 0.55 / −4% | `varieties.ts:32-51` | source-verified | Confirmed |
| `storage_sensitive` flag reaches engine mirror | `catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS:250-261`, validation `:133-140`; `crop-quality.ts:1201,1227` | source-verified | Confirmed — CE-01 FIXED |
| Inherits corn planting slopes | `timing-curves.ts#PLANTING_SLOPES:36`, `#TIMING_CROP_ALIASES:183-185` | source-verified | Confirmed — CE-02 open |
| Provisional RMA profile | `calibrated-finance.ts#RMA_CROP_PROFILES.corn_early:148-160`; `timing-curves.ts:931-940` | source-verified | Confirmed — CE-03 open |
| −8-day maturity = 175 GDD-day delta | `corn_early.json:7`, `varieties.ts:34,45` | source-verified + source-derived | Confirmed — CE-04 open |
| Low-confidence provenance | `corn_early.json:73-102` | source-verified | Confirmed — CE-05 open |
| Grain-handling alias to corn live | `postharvest.ts:167`; `crop-completion.ts:374,425` | source-verified | Confirmed fixed |
| Every outlet pays settled truth | `market-sale-paths.ts#settledLotPriceCents:205` | source-verified | Confirmed fixed |
| Aliased Ky / stress / disease live | `yield.ts#WATER_STRESS_KY#waterStressFactor`; `varieties.ts:49` (disease 0.55) | source-verified | Confirmed |
| Invariants across tick/year | `tick.ts#runTick:80` → `state/invariants.ts#assertStateInvariants:106` | source-verified | Confirmed |

## Changes from prior audit

- **CE-01 resolved**: `STORAGE_SENSITIVE_CROP_IDS` now includes `corn_early` and catalog loading enforces the mirror; the High finding no longer reproduces and is retained as a now-fixed item.
- **No regressions** found in the remaining alias/calendar/provenance items on the current tree.
- **CE-02/CE-03/CE-04/CE-05 re-confirmed** against current source.

## Runtime and economics

No dispatcher probe was authorized or run. All magnitudes are state-derived; a fixed-seed 365-day `corn_early` season compared against full-season corn (including frost-escape value and the −4% premium) is required to establish economic viability, which remains **Not verifiable**.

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
- `src/farmbench/catalog/data/crops/corn_early.json:1-104`
- `src/farmbench/engine/timing-curves.ts:37-49,190-208,952-961`
- `src/farmbench/engine/calibrated-finance.ts:134,148`

No live model provider, full test suite, or `bun test` run was performed; runtime behaviour is **not re-probed**. Committed artifacts are dated evidence, not proof that today's source behaves identically.