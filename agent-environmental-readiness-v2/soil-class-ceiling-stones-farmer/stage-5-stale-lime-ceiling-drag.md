# Stage 5 — Stale lime ceiling drag

**Question:** does old lime stop lifting pH and yield response? **Verdict: broken — the staleness state is observed, but its yield factor has no caller and the window is unreachable in a scored year.**

## Design intent
`lat.md/enterprise-economics.md#Varieties and soil grading` says `LIME_STALE_SEASONS` ages lime and `lat.md/crops.md#Soil` lists `applyLime`/pH quality. `lat.md/precision-agronomy.md#Soil testing`/`#Variable rate` cover re-testing and lime recommendations. The CHANGELOG claims environmental quality is priced into NAV.

## What works
- `limeStaleStatus` implements the rule: stale after 3 seasons (or `LIME_STALE_DAYS = 3×365`) without a re-test (`src/farmbench/engine/soil-grading.ts:190-267`).
- It is surfaced: `get_field_status` returns `limeStatus` and `limeStale` (`src/farmbench/tools/registry/observability.ts:966-968`; `src/farmbench/engine/observe-alerts.ts:1301-1313`; `FieldObservation.limeStale` at `src/farmbench/engine/observe.ts:179`).
- Fresh lime physically raises pH (`applyLime`, `src/farmbench/engine/soil.ts:623-635`) and pH gates yield via `phQualityFactor` in the live quality fold (`src/farmbench/engine/agronomy.ts:1201-1203`; `soil.ts:638-645`).

## What is broken for an AI agent
- **Dead yield factors:** `limeStalenessYieldFactor` and the combined `soilGradingQualityFactor` have no production callers (`soil-grading.ts:270-297`). Nothing reduces yield because lime has gone stale; only the observation flag changes.
- **Unreachable window:** no opening scenario sets an old `appliedYearIndex`/`appliedDay` for lime. With `yearIndex = 0` in a 365-day run, `seasonsSinceApplication = 0` and `daysSinceApplication < 1095`, so `stale` is always false.
- The stale rule is not priced in `environmentalQualityBreakdown` (`src/farmbench/engine/scoring.ts:270-368`).

## How to fix
1. Call `soilGradingQualityFactor({ soilClass, compaction, stoneLoad, lime: limeStaleStatus(...) })` at settlement (or multiply `phQualityFactor` by `limeStalenessYieldFactor`) so stale lime actually drags yield.
2. Add an opening with lime applied ≥3 seasons earlier and no re-test (or a reachable `staleAfterDays` override); expose `reason` through `get_field_status` with `enablingTool: 'soil_test'`.
3. Add a seeded counterfactual proving stale vs re-tested lime yield/NAV differ.
