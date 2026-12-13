# Stage 4 - Trial inference

A strip trial must produce a state-bound confidence interval the agent can use in a real input decision.

## Trace

- **Exposed.** `run_strip_trial`, `get_trial_results`; settlement through `settleStripTrialsNight` on finance Night.
- **Reachable.** The trial needs a real field, a crop with at least two registered varieties, two different varieties, 2-6 replicates, 1-3 years, cash and owner hours. It is capped by `MAX_STRIP_TRIALS`.
- **Executed.** `createStripTrialRecord` persists the trial with cost, owner hours and the sensor/subscription-derived `noiseMultiplier`. On Night, `settleStripTrialRecord` writes each due year's result; at completion `settleStripTrialsNight` computes `stripTrialEstimate` and, if the 80% interval excludes zero with high confidence, writes `recommendedVarietyId` on the record and `varietyId` on the public trial row.
- **Effective.** The trial's true response is `varietyB.yieldPotentialFactor - varietyA.yieldPotentialFactor`, the same attribute the planting handler applies as `varietyYieldFactor`. So acting on the recommendation has a real yield effect. The agent must choose it at planting; no handler applies it automatically.
- **Observable.** `get_trial_results` publishes per-year results, pooled mean, standard error, 80% interval and confidence band; the completed public row carries the recommended variety.
- **Settled.** Setup posts once; no further cash.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Scheduler/Night | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Start | `run_strip_trial` | info-economy handler | trial record | - | `infoNetwork.stripTrials` | [[src/farmbench/tools/registry/info-economy.ts]] | source-verified |
| Settle | Night | `settleStripTrialsNight` | year results, recommendation | finance Night | records + `stripTrials` | [[src/farmbench/engine/strip-trials.ts#settleStripTrialsNight]] | source-verified |
| Estimate | `get_trial_results` | `stripTrialEstimate` | - | - | - | [[src/farmbench/engine/strip-trials.ts#stripTrialEstimate]] | source-verified |
| Decision | - | `stripTrialVarietyDecision` | recommendation | - | `recommendedVarietyId` | [[src/farmbench/engine/strip-trials.ts#stripTrialVarietyDecision]] | source-verified |
| Consume | `plant` | planting handler | variety yield factor | - | `varietyId` | [[src/farmbench/tools/registry-work-order-planting.ts]] | source-verified |

## Findings in this stage

- **INF-01 (Medium):** the trial's state-bound variety recommendation is written but never read by a handler. `stripTrialVarietyDecision` is consumed only inside `settleStripTrialsNight`; `plant` accepts a caller `varietyId` and never consults `state.stripTrials[].varietyId`. The agent can use it as advice, but no engine path turns it into the decision, and there is no value-of-information settlement.

## Result

**Partially functional.** Inference is real, grounded and state-bound; the decision leg is agent-only (INF-01). Not runtime-probed.
