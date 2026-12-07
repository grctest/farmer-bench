# Findings and fixes

Ranked by severity. Evidence class source-verified unless noted.

## F09-01

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/strip-trials.ts:248` `stripTrialVarietyDecision`; writers `:345-354`, `:368-381`; consumer search `rg recommendedVarietyId` returns only these lines
- Why: A paid strip trial can reach a high-confidence, interval-excluding-zero variety recommendation, and it is persisted on the record and mirrored to `state.stripTrials.varietyId`, but no work-order, planting or seed-order path reads it. The purchase therefore cannot change a decision on its own; the information is a dead-end record, exactly the "advisory-only record" the lens treats as a finding.
- Exact fix: In the plant/seed-order tool (and `createWorkOrder` for planting), when the field's crop has a completed `state.stripTrials` entry with a `varietyId`, surface it as the default variety and include `recommendedVarietyId` plus `basis: strip_trial_high_confidence` in the tool result; optionally refuse a variety that contradicts a high-confidence recommendation with a `STRIP_TRIAL_CONFLICT` code.
- Positive regression scenario: after a 3-year high-confidence trial favoring variety B, the planting tool defaults to B and reports the recommendation.
- Negative regression scenario: with no completed trial, the planting tool behaves exactly as today.

## F09-02

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/strip-trials.ts:172-233` `stripTrialEstimate` vs `:287-321` `settleStripTrialRecord`
- Why: `stripTrialEstimate` recomputes each year's result live from `trialYearResult` instead of reading the frozen `settledResults`. Today both use the same function so they agree, but any later change to the RNG or formula would make the estimate the agent acts on diverge from the settled record, breaking the "settled/durable" guarantee.
- Exact fix: For years already in `trial.settledResults`, reuse those entries; compute only un-settled ready years.
- Positive regression scenario: with two settled years, the estimate equals the persisted `settledResults` means.
- Negative regression scenario: a trial with no settled results still returns the live first-year estimate.

## F09-03

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/info-value.ts:171-181` pricing.scouting
- Why: The scouting price row is built from `histories`, which only contains fields that already have scouting records. A field never scouted has no quoted cost, so the agent cannot compare scouting ROI before the first spend.
- Exact fix: Iterate `state.fields` (optionally filtered by `fieldId`) and use each field's `acres`, falling back to the existing histories for any legacy field no longer in state.
- Positive regression scenario: an unscouted field with 100 acres shows `costCentsPerVisit: 4000` (1,500 + ceil(100×25)).
- Negative regression scenario: a scouted field still shows the same row it does today.

## F09-04

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/info-value.ts:150-154`; scorer `src/farmbench/engine/weather.ts:1792-1827`
- Why: `legacyIntervalCoverage` is fed every submission, including price. The weather-only scorer does not skip an unknown variable when no resolver list is supplied and uses `weather.precipMm > 0 ? 100 : 0` as the actual, so price interval coverage is scored against a rain indicator. This corrupts the ROI readout the agent uses to value its forecast purchases.
- Exact fix: Filter to non-price submissions before the legacy call, as `info-economy.ts:1274-1276` already does.
- Positive regression scenario: with one weather and one price interval, `legacyIntervalCoverage.submissions` counts only the weather one.
- Negative regression scenario: weather-only submissions produce unchanged coverage.

## Counts

- Critical: 0
- High: 0
- Medium: 1 (F09-01)
- Low: 3 (F09-02, F09-03, F09-04)
