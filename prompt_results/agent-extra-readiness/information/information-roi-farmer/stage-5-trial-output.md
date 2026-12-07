# Stage 5: Trial output

Does `stripTrialEstimate` produce a result that reaches a real practice or input decision?

- Stage gate: Effective + Settled
- Verdict: Partially functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Multi-year estimate with 80% interval | Pass | `strip-trials.ts:172-233` |
| Confidence graded by years and SE | Pass | `strip-trials.ts:226-232` |
| Winning variety only at high confidence and interval excluding zero | Pass | `strip-trials.ts:248-273` |
| Night settlement freezes yearly results | Pass | `strip-trials.ts:287-321`, `:328-393` |
| Recommendation persisted | Pass | `strip-trials.ts:345-354` |
| Recommendation mirrored to public state | Pass | `strip-trials.ts:368-381` (`varietyId`) |
| A live consumer changes a planting/input decision | **Fail** | `recommendedVarietyId` / `state.stripTrials.varietyId` are written but read by no work-order or plant path |

## Trace

- Tool/schema: `run_strip_trial`, `get_trial_results`.
- Registration/availability: order 82 / 82.5.
- Handler: `info-economy.ts:835-1018`, `:1030-1054`.
- Engine mutation: trial record, then Night settlement.
- Scheduler/Night caller: `settleStripTrialsNight`.
- Persisted state/invariants: `infoNetwork.stripTrials`, `state.stripTrials`.
- Observation/alert: `stripTrialAlerts` (`strip-trials.ts:408`).
- Ledger/NAV: cash debit at setup.
- Source symbol: `src/farmbench/engine/strip-trials.ts:248`
- Evidence class: source-verified (consumer absence verified by `rg recommendedVarietyId`)

## What works

The trial produces a statistically bounded estimate and a persisted recommendation, and the alert names `get_trial_results`.

## What is broken or missing for an AI agent

The recommendation is a dead-end record: nothing in the engine reads it, so the paid trial cannot by itself change a decision. Only an agent that remembers to apply it manually changes anything. Tracked as [F09-01](findings-and-fixes.md#f09-01).

## How to fix

Surface the recommendation in the planting/seed-order tool defaults, or gate a "plant recommended variety" path on it. See findings.
