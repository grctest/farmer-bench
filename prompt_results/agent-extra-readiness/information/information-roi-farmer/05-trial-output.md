# Stage 5 — Trial output

Does `stripTrialEstimate` reach a real practice or input decision rather than sitting in `data`?

## What works

- `stripTrialEstimate` (`src/farmbench/engine/strip-trials.ts:148-209`) pools completed years, builds an 80% interval and grades confidence. `settleStripTrialsNight` (line 260) freezes results and mirrors `resultYieldPerAcre`/`resultError` onto public `state.stripTrials` once the horizon is reached. **[source-verified]**
- Live callers: `get_trial_results` (`src/farmbench/tools/registry/info-economy.ts:890,925`), `get_strip_trials`/`get_value_of_information` (`src/farmbench/tools/registry/info-value.ts:105`). **[source-verified]**

## What is broken / missing

- **No decision consumer.** Direct search across `src/` shows `state.stripTrials` is read only by the read tools above and `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:74,220` (validation). No planting, variety, input-rate or work-order code reads `stripTrials` or `stripTrialEstimate`. The trial's answer is advisory-only data. **[source-verified]**
- All real callers are read-only handlers: `stripTrialEstimate` never mutates state and no settlement path consumes its `confidence`/`annualMeanDifference`. **[source-verified]**

## Fix

Add a live consumer: e.g. let `plant_field` accept `trialId` and choose `varietyB` when `confidence === 'high'` and the estimate is positive, recording the trial basis in the work order; or wire the estimate into the fertilizer/seed-rate planning path.
