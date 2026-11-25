# Stage 6 — Experiments (precision agronomy)

**Stage verdict:** Partially functional.

**Scope:** `run_strip_trial`, `get_trial_results`/`get_strip_trials`; two registered varieties, 2–6 replicates, 1–3 year duration, cash/owner hours, yearly noisy results, confidence intervals and usability inside 365 days.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | source-verified | Trial tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Generated. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Cash/hour gate. |
| Handler | `src/farmbench/engine/strip-trials.ts#createStripTrialRecord` (63) | source-verified | Trial record. |
| Engine mutation | `src/farmbench/engine/strip-trials.ts#stripTrialEstimate` (148), `#STRIP_TRIAL_MIN_YEARS` (30) | source-verified | Estimate/horizon constant. |
| Scheduler / Night caller | `src/farmbench/engine/finance-system.ts` (strip-trial settlement) | source-verified | Night settlement wired. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Trial records bounded. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Trial results visible. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Trial costs post. |

## Positive path

A trial is created with bounded replicates/duration, charged cash/owner hours, and settled at Night with a noisy estimate; `STRIP_TRIAL_MIN_YEARS = 1` makes a one-year result possible inside the horizon.

## Negative / guard path

Whether the estimate is confidently usable for a later decision was not runtime-probed; no claim is made. Duplicate trial ids are source-verified to be bounded but not executed.

## Findings

- None stage-unique source-verified; see [findings-and-fixes.md](findings-and-fixes.md).
