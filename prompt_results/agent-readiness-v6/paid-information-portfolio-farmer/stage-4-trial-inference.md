# Stage 4 — Trial inference (strip trials)

Claim class: source-verified; confidence-gate arithmetic source-derived.

## Evidence matrix

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `run_strip_trial` + `get_trial_results`/`get_strip_trials` (`info-economy.ts:840-977`, `info-value.ts:57-65`) |
| Reachable | Pass | Cost `5,000 + ceil(acres×reps×40)¢` (`engine/strip-trials.ts:59-70`), reps 2–6, years 1–3 (`:111-117`), cash+hours gates (`info-economy.ts:897-915`), fidelity captured at creation: field_sensor × agronomy-subscription (`:865-876`) |
| Executed | Pass | `createStripTrialRecord` (`strip-trials.ts:87-132`) state-bound id `TRIAL-y-d-n`; one `payCash` (`info-economy.ts:911-915`); Night settlement `settleStripTrialsNight` (`strip-trials.ts:328-393`) called from `engine/finance-system.ts:203` |
| Effective | **Fail (decision binding)** | Estimate/CI live (`stripTrialEstimate:172-233`, 80% CI ±1.2816·SE, pooled pre-current-year). `stripTrialVarietyDecision:248-273` writes `recommendedVarietyId` + mirrors `varietyId` onto `state.stripTrials` (`:345-383`) — but grep: `recommendedVarietyId` occurs **only** in `strip-trials.ts`; no planting/input handler consumes it. Agent may manually plant the winner; system binds nothing (F110-01, F110-04) |
| Observable/recoverable | Pass | `get_trial_results` recomputes estimate from seed; alerts `stripTrialAlerts:408-437` name `get_trial_results`; settled years frozen on record (`settleStripTrialRecord:287-321`) so replay cannot re-roll |
| Settled/durable | Pass | Year-ready gate `stripTrialYearReady:48-56` (first year day≥300); `settleStripTrialRecord` append-only; public record flips `complete` once |
| Repeatable/economical | **Fail for 1–2 yr trials** | Confidence: high only if ≥3 years & SE<|mean|/2, moderate ≥2, else low (`:226-231`); decision requires high + CI excludes 0 (`:251-263`). Therefore durationYears 1–2 trials can **never** produce a decision (source-derived impossibility). 3-year cost example: 5,000+40×acres×reps — paid before any usable verdict |

## Trace

`run_strip_trial` → record in infoNetwork + `state.stripTrials` mirror → Night `settleStripTrialsNight` freezes year results, computes decision at horizon → `get_trial_results`/`get_value_of_information` (read) → **dead end**: no `plant_field`/input handler reads `recommendedVarietyId`/`varietyId` (grep-verified). Ledger: setup debit only; no yield settlement tied to trial outcome.
