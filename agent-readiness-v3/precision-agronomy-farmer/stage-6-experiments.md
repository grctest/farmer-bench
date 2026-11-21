# Stage 6 — Experiments

Can the agent design a strip trial at real cost, and does a usable response estimate ever arrive inside the scored horizon?

Intended behavior: `lat.md/precision-agronomy.md#Strip trials` says trials estimate product response over replicates and years at a real cost, bounded by `STRIP_TRIAL_MIN_YEARS`/`MAX_YEARS`, with a response estimate usable for next decisions.

## What works now

- `run_strip_trial` is exposed and functional as a booking: seed-1 probe returned OK with id `TRIAL-0-5-1`, `cropId:'corn'`, `replicates:3`, `durationYears:1`, `stripAcres:2`, `costCents:9,800`, `ownerHours:3`, and a computed `estimate` envelope in the creation response (`src/farmbench/engine/strip-trials.ts#createStripTrialRecord`; tool in `src/farmbench/tools/registry/info-economy.ts:750-830`).
- Cost and owner-hour accounting is real; the design bounds (`STRIP_TRIAL_MIN_REPLICATES`, `MAX_YEARS`) are enforced in `src/farmbench/engine/strip-trials.ts:30-32,74-105`.
- `get_trial_results` and `get_strip_trials` are exposed and return the trial record (`info-economy.ts:877,912`; `src/farmbench/tools/registry/info-value.ts:104-106`).

## What is broken or missing now

- **The response estimate never resolves (PA-13, Medium).** Probe immediately after booking: `annualMeanDifference:null`, `results:[]`, `completedYears:0`, `confidence:"none"`. A full 365-day seed-1 season probe still did not yield a settled estimate.
- **Night settlement is dead code (PA-13 root cause).** `settleStripTrialsNight` and `settleStripTrialRecord` exist (`src/farmbench/engine/strip-trials.ts:212-302`) but `settleStripTrialsNight` has **no callers** anywhere in `src/`. `toStripTrialState` freezes `completedYears:0`/`status:'running'` at creation (`src/farmbench/tools/registry/info-records.ts:98-114`).
- **No decision consumes the estimate.** `stripTrialEstimate` is called only by read tools (`info-economy.ts:877,912`, `info-value.ts:105`); `plant_field`/variety selection ignore `annualMeanDifference`. Even if it resolved, the agent could not act on it through a decision tool.
- `durationYears:1` is accepted and the probe's `nextResultYearIndex:0`, but nothing advances the result at the year boundary, so the minimum-horizon trial cannot pay back within the 365-day scored run.

## Exact fixes

1. Call `settleStripTrialsNight(state, seed)` from the Night season rollover in `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (or the year-boundary hook in `src/farmbench/engine/tick.ts`), writing resolved `results`/`completedYears` back to `extendedSystems.infoNetwork.stripTrials` via `settleStripTrialsNight`'s returned state.
2. Expose the settled `annualMeanDifference`, `standardError` and `confidence80` in `get_trial_results` (`src/farmbench/tools/registry/info-economy.ts:877`) instead of only the forecast estimate.
3. Have `plant_field` variety choice or a `select_variety` tool read a settled `annualMeanDifference` for the crop, or add a one-year result type explicitly documented as fitting the scored horizon; update `lat.md/precision-agronomy.md#Strip trials` accordingly.
