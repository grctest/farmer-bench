# Stage 6 - Experiments (strip trials)

Does a strip trial produce a yearly noisy estimate with confidence bounds, and can any
estimate actually inform a decision inside the 365-day horizon?

**Stage verdict: partially functional** (F08-01).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `run_strip_trial`, `get_trial_results`, `get_strip_trials` each registered once (`info-economy.ts`; `info-value.ts#infoValueToolEntries`) | source-verified | pass |
| Reachable - varieties | two registered, different varieties for the crop (`varietiesForCrop`; `createStripTrialRecord` throws when A == B) | source-verified | pass |
| Reachable - shape | replicates `STRIP_TRIAL_MIN_REPLICATES` 2 .. `MAX` 6; duration `MIN_YEARS` 1 .. `MAX` 3; trial cap (`MAX_STRIP_TRIALS`); invalid input returns `VALIDATION_ERROR` | source-verified | pass |
| Reachable - cash/hours | cost `5000 + ceil(acres * replicates * 40)` and owner hours `min(8, 1 + replicates*0.5 + acres/80)` checked before committing (`stripTrialCostCents`, `stripTrialOwnerHours`) | source-verified | pass |
| Executed | record `TRIAL-<year>-<day>-<n>` with noise multiplier from sensors x agronomy subscription, persisted on `infoNetwork.stripTrials`; ledger posts the fee | source-verified | pass |
| Effective - yearly result | `trialYearResult` draws seeded weather, variety response from the variety table, and plot noise scaled by `noiseMultiplier`; returns means, difference, standard error and 80% interval | source-verified | pass |
| Effective - settlement | `settleStripTrialsNight` writes `settledResults` when a trial year is ready (day 300 in the start year, day 365 afterwards), mirrors `seasonsObserved`/`resultYieldPerAcre`/`resultError` onto `state.stripTrials` at completion, and sets a recommended variety only when `stripTrialVarietyDecision` is non-null | source-verified | pass |
| Effective - decision reachable | `stripTrialEstimate` sets `confidence: 'high'` only when `results.length >= 3`; `stripTrialVarietyDecision` requires `'high'`. With `durationYears = 1` the estimate has one season and can never be high; with a 365-day horizon, 2-3 year trials cannot complete. So no in-horizon trial can yield a decision | source-verified | **fail - F08-01** |
| Observable - alert | `stripTrialAlerts` publishes a deadline, `daysUntilResult` and `enablingTool: get_trial_results`; `stripTrialYearReady` drives readiness | source-verified | pass |
| Observable - next result | `nextResultYearIndex` when no season is complete is `startYearIndex + 1`, even though the start year's day-300 result is the next one due | source-verified | **fail - F08-01 (related)** |
| Settled / durable | settled results are stored once per year; ids are sequenced per day | source-verified | pass |

## Trace

- Public tools: `run_strip_trial fieldId cropId varietyA varietyB durationYears
  replicates`, `get_trial_results`, `get_strip_trials`.
- Handler: `info-economy.ts` run branch; `info-value.ts` pass-through aliases.
- Engine: `createStripTrialRecord`, `stripTrialEstimate`, `stripTrialYearReady`,
  `stripTrialVarietyDecision`, `settleStripTrialRecord`, `settleStripTrialsNight`,
  `stripTrialAlerts` (`src/farmbench/engine/strip-trials.ts`).
- Night caller: `settleStripTrialsNight` in the finance-system Night tick
  (`src/farmbench/engine/finance-system.ts:201`).
- Persisted state: `extendedSystems.infoNetwork.stripTrials[]` and the public
  `state.stripTrials[]` mirror.
- Ledger/NAV: trial fee to a professional-fees account; no NAV asset.

## F08-01 (High) summary

Source arithmetic proves the impossibility: one season -> `confidence: 'low'` ->
`stripTrialVarietyDecision` returns null. Only a 3-season trial can reach `'high'`,
which a 365-day horizon cannot contain. The related `nextResultYearIndex` bug also
points the agent at the wrong next result while the start-year season is pending.
See `findings-and-fixes.md#F08-01`.
