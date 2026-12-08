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

## Enhancement pass

Re-verified from current source (seed 42 setup unchanged; runtime not
re-probed):

- F1: `soil-test.ts:783-786` (measurement), `:551-555` (settlement mutation),
  `soil.ts:777-785` (flux raises the nitrate pool).
- F2: `observe.ts:764-773`, `registry-work-orders.ts:1449-1464`,
  `soil-test.ts:545-549`, `nutrient-timing.ts:129-139`.
- F3: `field-work.ts:1143-1207`.
- F4: `field-work.ts:1218-1234`, `:1258-1261`.
- F5: `yield.ts:17-33`.
- NEW-01: `field-work.ts:1242-1288` (immediate application without a
  settlement marker) vs `soil-test.ts:538-543` (marker-only skip); reachability
  bounded by `soil-test.ts:398-402` (turnaround is at least one day).

Could not verify: runtime yield/value impact of F1 (no probe), and whether every
fertiliser route uses the same credited-rate check. Source-verified facts only.

Queries/reads used: `grep` for `soilTestNitrateCredit`,
`filedSoilTestForYear|latestCompletedSoilTest|soilTestNitrateCredit\(`;
direct reads of `soil-test.ts:300-599,760-889`,
`field-work.ts:1014-1293`, `observe.ts:750-804`,
`registry-work-orders.ts:1420-1509`, `nutrient-recommendations.ts:580-689`,
`nutrient-timing.ts:110-139`, `yield.ts:1-45`, `soil.ts:740-809`,
`strip-trials.ts:310-349`. No bash, no test/harness/lat CLI run.

Evidence-class summary for the enhancement pass: source-verified - all five
re-verifications and NEW-01; committed-artifact - none; runtime-probed - none;
historical - none.
