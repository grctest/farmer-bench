# Verification

## Fixed evidence setup

- Seed: **42**, ruleset: **current**, opening scenario: **standard diversified farm**, horizon: **365 days**.
- Runtime: **not re-probed**.

## Verified (source-verified)

- `soil_test` tool and handler `src/farmbench/tools/registry/field-work.ts:1014`, `:1090-1290`.
- `createSoilTestRecord`, `measureComposite`, `soilTestNitrateCredit`,
  `settleSoilTestNitrateCredits` in `src/farmbench/engine/soil-test.ts`
  (`:353`, `:770`, `:484`, `:527`).
- Night caller `settleStripTrialsNight` `src/farmbench/engine/strip-trials.ts:328-332`
  wired from `src/farmbench/engine/finance-system.ts:201`.
- Recommendation authority `src/farmbench/engine/nutrient-recommendations.ts:462-482`, `:581-732`.
- Advice readout `src/farmbench/tools/registry/observe.ts:764-796`.
- Order path `src/farmbench/tools/registry-work-orders.ts:1440-1498`.
- Decay `src/farmbench/engine/nutrient-timing.ts:129`.
- Uptake/quality `src/farmbench/engine/crop-nutrients.ts:192-322`,
  `src/farmbench/engine/agronomy.ts:1375-1377`, `src/farmbench/engine/yield.ts:17-33`.

## Not verified

- Runtime yield/value impact of F1 was not probed; the direction (higher pool →
  higher sufficiency) is source-derived from `crop-nutrients.ts:250-265`.
- Whether every fertiliser route (manual, work order, variable-rate) uses the
  same credited-rate check; only the N work-order path at
  `registry-work-orders.ts:1475-1499` was inspected.

## Queries used

`rg` is unavailable here; equivalent searches:

```text
soilTestNitrateCredit|settleSoilTestNitrateCredits|authoritativeCreditedNRecommendation|applyCropNutrientUptake|createSoilTestRecord
nitrateCreditDecay
function measureComposite
name: 'soil_test'
grep -n '^export function' src/farmbench/engine/soil-test.ts src/farmbench/engine/nutrient-recommendations.ts
```

## Evidence classes

| Class | Use |
|---|---|
| source-verified | all stage facts and all five findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | none relied on |

## lat.md

No `lat.md/` change (reports only). `lat check` not run: the brief forbids the
lat CLI and it is not installed.
