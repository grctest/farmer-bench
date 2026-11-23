# Stage 5 — Trial output

## Question

Does `stripTrialEstimate` produce a result that reaches a real practice or input decision rather than sitting in `data`?

## Intended contract (docs)

`lat.md/precision-agronomy.md#Strip trials` says a trial "estimates product response over replicates and years at a real cost" and names `stripTrialEstimate` as the response estimate. `lat.md/tool-catalog.md#Info, compliance, and systems` lists `get_strip_trials`/`get_trial_results` as reads. `lat.md/information-programs.md#Sensors and subscriptions` says yield monitors make trial results more precise.

## What works

- `run_strip_trial` is real and priced (stage 3). `stripTrialEstimate` (`src/farmbench/engine/strip-trials.ts:148-209`) computes a structured `{annualMeanDifference, standardError, confidence80, confidence}` and `get_trial_results` returns it; the paid run's `estimate` is `confidence:'none'` at setup (0 completed years).
- Night settlement is wired: `settleStripTrialsNight` (`strip-trials.ts:260-305`) is called by `createFinanceSystem` (`src/farmbench/engine/finance-system.ts:123`) and mirrors a completed pooled result onto `state.stripTrials[].resultYieldPerAcre`/`status:'complete'`. `settleStripTrialRecord` stores per-year `settledResults`.

## What is broken or missing for an AI agent

- **No decision consumer exists for the estimate.** Grep of live callers: `stripTrialEstimate` is called only by `run_strip_trial` (`info-economy.ts:877`), `get_trial_results` (`:912`) and `get_value_of_information` (`info-value.ts:105`). `resultYieldPerAcre` is read only by `invariants-sensing-marketing-water.ts:220-240` (validation) and `sensing-state.ts:58` (type). No planting, variety-selection, seeding-rate or input-rate path reads either value. `lat.md/precision-agronomy.md#Strip trials` promises a "real cost" response estimate; it is advisory-only on the live path.
- **The result cannot arrive inside the 365-day season.** `settleStripTrialRecord` only settles a year when `clock.yearIndex > trial.startYearIndex + settled` (`strip-trials.ts:231`). Even a 1-year trial started on day 1 settles on day 1 of year 1 — outside the scored horizon. The `--seed 1` full-season probe ends at day 365 with `status:'running', seasonsObserved:0, resultYieldPerAcre:null`.
- **Read-time recomputation duplicates settlement.** `stripTrialEstimate` recomputes every year via `trialYearResult` on each call (`:153-158`) instead of reading `settledResults` written at night; the two paths can diverge if the trial record or seed handling changes. This is a dead/duplicate seam rather than a single source of truth.
- **Numeric snake_case args silently lengthen the trial** (stage 3): `duration_years:1` is dropped and the 2-year default is charged, which pushes the (already unreachable) result further out.

## Fix

1. Make settlement usable in-season: settle a completed trial year at the crop-year close (`clock.day === 365`) of `startYearIndex + settled` rather than only when `yearIndex >` it, or allow `durationYears: 1` with a mid-season result hook tied to harvest.
2. Wire the result into a real decision: have `createPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`) consult `state.stripTrials` for a completed same-field/same-crop trial and pick the higher-yielding `varietyA`/`varietyB`, exposing the chosen trial id in work-order `data` for attribution.
3. Replace the recompute in `stripTrialEstimate` with `trial.settledResults` when present, falling back to `trialYearResult` only for an unsettled trial; add a regression test that read-time and settled estimates match.
4. Add the numeric alias fix from stage 3 so a requested 1-year trial is actually recorded.

## Evidence citations

`src/farmbench/engine/strip-trials.ts#stripTrialEstimate:148-209`, `#settleStripTrialRecord:223-253`, `#settleStripTrialsNight:260-305`, `#trialYearResult:308-395`; `src/farmbench/engine/finance-system.ts:123`; `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:220-240`; `--seed 1` probes `evidence/ab-season.json#paid.purchases.trial` (confidence `none`) and `#paid.terminal.stripTrials` (still `running` at day 365).
