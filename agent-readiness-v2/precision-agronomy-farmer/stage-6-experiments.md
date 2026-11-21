# Stage 6 — Experiments

## Intended behavior

Strip trials estimate input/variety response over replicates and years at a real cash and owner-hour cost, and the response should be usable for the next decision. `lat.md/precision-agronomy.md#Strip trials` names `STRIP_TRIAL_BASE_FEE_CENTS`, `STRIP_TRIAL_MIN_REPLICATES`, `createStripTrialRecord`, `stripTrialEstimate`, per-acre-replicate pricing, owner hours and `STRIP_TRIAL_MIN_YEARS`/`MAX_YEARS`. Source: `src/farmbench/engine/strip-trials.ts`, `src/farmbench/tools/registry/info-economy.ts` (`run_strip_trial`, `get_trial_results`, `get_strip_trials`).

## What works now

- **Trial design and booking work and are priced.** Probe `run_strip_trial({fieldId:'F-001',cropId:'corn',replicates:3,durationYears:1,stripAcres:2})` → OK: trial `TRIAL-0-5-1`, varieties `corn_full_110rm` vs `corn_early_95rm`, cost 9,800¢, owner hours 3, `noiseMultiplier:0.65`. `createStripTrialRecord` enforces min replicates/years bounds (`src/farmbench/engine/strip-trials.ts#createStripTrialRecord`, `:62-94`); the tool charges real cash and stores a bounded record (`src/farmbench/tools/registry/info-economy.ts:750-868`).
- **Read tools are reachable.** `get_trial_results` and `get_strip_trials` both returned the trial with fields for `annualMeanDifference`, `standardError`, `confidence80` and `nextResultYearIndex`.
- `stripTrialEstimate` itself computes a response over `durationYears` replicates with a standard error and confidence band (`src/farmbench/engine/strip-trials.ts:140-201`) — the math exists.

## What is broken / missing now

1. **The estimate never resolves inside the scored horizon (PA-13, still open).** Probe immediately after creation: `annualMeanDifference:null`, `results:[]`, `completedYears:0`, `confidence:"none"`, `nextResultYearIndex:0`. `toStripTrialState` freezes `seasonsObserved:0`/`status:'running'` at creation (`src/farmbench/tools/registry/info-records.ts:98-114`), and there is no night-tick caller that advances a trial to its `durationYears` boundary: `stripTrialEstimate` is consumed only by read tools (`src/farmbench/tools/registry/info-economy.ts:877,912`, `src/farmbench/tools/registry/info-value.ts:104-106`). The agent pays for an experiment that never returns a number it can act on within 365 days.
2. **No decision consumes the estimate even if it existed.** `annualMeanDifference` has no consumer in planting/variety selection, so even a settled trial would not change what the agent plants next.
3. **A one-year trial should fit the horizon but does not.** `durationYears:1` is within `STRIP_TRIAL_MIN_YEARS`/`MAX_YEARS`, yet `completedYears` stayed 0 through the probe — the result type is keyed to year boundaries that the night path never settles.

## Exact fixes

- **PA-13:** add a night-tick settlement that, when `clock.yearIndex` reaches `startYearIndex + durationYears`, computes `stripTrialEstimate` and writes `results`/`completedYears`/`annualMeanDifference` into the trial record (new helper in `src/farmbench/engine/strip-trials.ts`, called from the tick system in `src/farmbench/engine/tick.ts`/systems). Alternatively add a one-year result type that resolves after the harvest of the planting year so it fits the 365-day score.
- Expose the settled estimate in `get_trial_results` and have `plant_field`/variety selection read `annualMeanDifference` to choose a variety (`src/farmbench/tools/registry/info-economy.ts#getTrialResults`, `src/farmbench/tools/registry-work-order-planting.ts`).
- Update `lat.md/precision-agronomy.md#Strip trials` with the actual settlement cadence once wired.
