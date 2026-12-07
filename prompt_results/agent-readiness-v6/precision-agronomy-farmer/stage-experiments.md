# Stage 6 — Experiments

Tools: `run_strip_trial`, `get_trial_results`/`get_strip_trials`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | info network tools |
| Reachable | PASS | Cash/owner hours; 2-6 replicates; 1-3 years |
| Executed | PASS (source) | `createStripTrialRecord` (`engine/strip-trials.ts:87`), `stripTrialEstimate` (`:172`) |
| Effective | **FAIL for 1–2 year trials** | Decision needs `confidence==='high'`, which needs ≥3 results (`strip-trials.ts:226-231`, `:251-257`); `STRIP_TRIAL_MIN_YEARS = 1` (`:33`) |
| Observable | PASS | `stripTrialAlerts` (`:408`), `stripTrialYearReady` (`:48`) |
| Settled/durable | PASS | `settleStripTrialRecord` (`:287`), `settleStripTrialsNight` (`:328`) |
| Repeatable/economical | PARTIAL | F08-01: no in-year usable estimate for short trials |

## Trace
- Tool/schema: duration 1-3 years, 2-6 replicates, two varieties.
- Registration/availability: info network.
- Handler: `run_strip_trial`, results reads.
- Engine mutation: trial records; `settledResults`.
- Scheduler/Night caller: `settleStripTrialsNight` (`:328`).
- Persisted state/invariants: `stripTrialVarietyDecision` (`:248`) sets `recommendedVarietyId` only when high confidence.
- Observation/alert: `stripTrialAlerts` (`:408`).
- Ledger/NAV: `stripTrialCostCents` (`:59`), `stripTrialOwnerHours` (`:73`).
- Evidence class: source-verified.
- F08-01: for `durationYears=1` the loop yields 1 result → `confidence:'low'`; for 2 years → `'moderate'`; only 3 years can reach `'high'`. `nextResultYearIndex` is also `startYearIndex + results.length`, off by one for an empty 1-year trial (`:196`, `:222-225`).
