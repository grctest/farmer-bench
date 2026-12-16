# Stage 6 - Experiments

Goal: `run_strip_trial`, results; two registered varieties, 2-6 replicates, 1-3 years, cash/owner hours, yearly noisy results, confidence intervals, and whether any estimate is usable for a later decision inside 365 days.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `run_strip_trial` and results read tools in `infoEconomyToolEntries` | committed-artifact |
| Reachable | pass | costs 5,000 c setup + 40 c per acre per replicate, owner hours bounded | committed-artifact |
| Executed | pass | `createStripTrialRecord`; `settleStripTrialRecord`/`settleStripTrialsNight` settle each year at the year boundary | committed-artifact |
| Effective | **fail within horizon** | `stripTrialVarietyDecision` requires `estimate.confidence === 'high'` (`src/farmbench/engine/strip-trials.ts:249-266`), and confidence is `high` only at three years; a 1-year trial reports `low`/`moderate` at best, so no variety decision can ever be produced inside one 365-day season | source-verified |
| Observable / recoverable | pass | `stripTrialYearReady` includes the start year; `stripTrialAlerts` publishes progress | committed-artifact |
| Settled / durable | pass | each completed year frozen onto the record; pooled estimate mirrored once at horizon end | committed-artifact |

## Trace

- Tools: `run_strip_trial`, `get_trial_results`/`get_strip_trials`.
- Owner symbols: `src/farmbench/engine/strip-trials.ts#createStripTrialRecord`, `#stripTrialEstimate`, `#stripTrialYearReady`, `#stripTrialVarietyDecision`, `#STRIP_TRIAL_MIN_YEARS`; `src/farmbench/catalog/varieties.ts#selectStripTrialVarieties`.
- Night caller: `settleStripTrialsNight`.
- Invariants: replicate/years bounds, unique trial ids.
- Ledger/NAV: trial fees.

## Findings

- **PA-01 (High)** strip-trial decisions are unreachable inside the one-season horizon. See `findings-and-fixes.md`.
