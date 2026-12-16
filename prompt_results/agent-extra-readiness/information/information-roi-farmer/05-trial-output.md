# Stage 5 — Trial output

Question: does `stripTrialEstimate` produce a result that reaches a real practice or input decision?

## What works

- `src/farmbench/engine/strip-trials.ts#stripTrialEstimate` pools per-year B−A differences, builds an 80% interval at ±1.2816 SE, grades confidence by years and SE, and `stripTrialVarietyDecision` publishes a winning `varietyId` only at high confidence with an interval excluding zero (source-verified).
- `settleStripTrialsNight` is a live Night pass that freezes completed years onto the record and mirrors the pooled estimate into public `state.stripTrials`; `get_trial_results` and `info-value` expose the estimate.

## What is broken or missing

- No engine or tool consumer reads the published `varietyId`: planting accepts a variety from the catalog, not from the trial decision. The trial is an advisory read for the agent, not a settled practice change (F1).
- Cost is real (setup plus per acre per replicate, owner hours) while the payoff is a text recommendation, so ROI depends entirely on the agent heeding it.

## Evidence

- Source-verified: `strip-trials.ts` lines 173–360; grep shows `stripTrialVarietyDecision` called only inside `strip-trials.ts`.
