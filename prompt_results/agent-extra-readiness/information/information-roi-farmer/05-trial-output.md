# 05 — Trial output: does `stripTrialEstimate` reach a real decision?

**Question.** Does `stripTrialEstimate` (and the persisted `recommendedVarietyId`) reach a real practice or input decision rather than sitting in `data`?

**Stage verdict: FAILS within one 365-day season.** A strip trial's first result arrives at day 300 (after the planting window closed), its confidence after one year is `low`, `stripTrialVarietyDecision` requires `high` (3 completed years), and the public `state.stripTrials[].varietyId` field has no consumer. Inside one crop year a strip trial cannot change a variety decision or any settled input.

## The contract (`lat.md/precision-agronomy.md#Strip trials`)

The docs state: "`stripTrialEstimate` counts only years strictly before the current `yearIndex` … confidence is `high` only at three years with SE below half the mean, `moderate` at two, `low` at one, and `none` before any result", and "`stripTrialVarietyDecision` publishes a winning `varietyId` there only when confidence is `high` and the 80% interval excludes zero."

## Source trace

- `src/farmbench/engine/strip-trials.ts#stripTrialYearHarvestDay` (line 39): returns `max(startDay, 300)` for the start year, `365` in later years. A trial started on day 1 has its first result on day 300.
- `src/farmbench/engine/strip-trials.ts#stripTrialEstimate` (line 173): confidence is `high` only when `results.length >= 3 && standardError < |mean| * 0.5`; otherwise `moderate` at `>= 2`, `low` at 1.
- `src/farmbench/engine/strip-trials.ts#stripTrialVarietyDecision` (line 249): returns `null` unless `estimate.confidence === 'high'` *and* the 80% interval excludes zero.
- `src/farmbench/engine/strip-trials.ts#settleStripTrialsNight` (line 329): the only writer of `recommendedVarietyId` / `state.stripTrials[].varietyId`; it calls `stripTrialVarietyDecision` after `settleStripTrialRecord`.
- **No live consumer of `state.stripTrials[].varietyId`.** A repository-wide search for `stripTrials` finds only `src/farmbench/engine/strip-trials.ts` (writer), `src/farmbench/engine/state/types.ts` (type) and `src/farmbench/engine/state/invariants-sensing-marketing-water.ts` (validation). `get_trial_results` recomputes from `extendedSystems.infoNetwork.stripTrials` and does not read the public `varietyId`.
- The only consumer of a trial result is the agent itself, via `get_trial_results` (and `get_value_of_information`'s `trialEstimates`).

## Runtime evidence (seed 1)

`probes/probe-05-strip-trial-decision.seed1.ts` / `.out` builds a real trial record with `createStripTrialRecord` and calls the public estimate functions across clocks:

| Trial | At year 0 / day 300 | Year 1 | Year 2 | Year 3 |
|---|---|---|---|---|
| 1-year, 3 reps | completed 1, mean +21.441, **confidence low**, decision `null` | stays 1 year, `null` | `null` | `null` |
| 2-year, 3 reps | completed 1, mean +15.461, **low**, `null` | low, `null` | completed 2, mean +5.478, **moderate**, `null` | `null` |
| 3-year, 3 reps | completed 1, mean +30.568, **low**, `null` | low, `null` | completed 2, mean +25.669, **moderate**, `null` | completed 3, **high**, decision `corn_full_110rm` |

- `stripTrialYearHarvestDay` for year 0 is `300` in all three cases and `stripTrialSettlementDue` at day 300 is `true` — the first read lands at day 300, after the April–May planting window.
- Only a 3-year trial reaches a `varietyId`, and only at the start of year 3 — two full crop years after the 365-day scored season ends.
- I also confirmed the crop-variety gate: `probe-01-orientation-exposures.seed1.out` shows `run_strip_trial` on `cropId: 'corn_early'` returns `UNKNOWN_CROP` ("crop has fewer than two registered varieties") because only `corn_early_95rm` is registered under that crop id; the full `corn` crop has `corn_early_95rm` + `corn_full_110rm` and accepts a trial.

## What an agent can actually do with the output

- On `get_trial_results`, the response is a `StripTrialEstimate[]`: year result, pooled mean, standard error, 80% interval, confidence label. That is real information the agent could act on with its own judgement (it could pick `varietyB` after one year despite `confidence: 'low'`).
- But the engine itself never routes that estimate to a decision: `plant_field` does not read `state.stripTrials`, and `state.stripTrials[].varietyId` is dead data.
- The scored 365-day season ends before any high-confidence recommendation exists, so the engine-provided `varietyId` cannot be used in the season it was paid for.

## How to fix

- `src/farmbench/engine/strip-trials.ts#stripTrialVarietyDecision`: add a one-year decision grade (e.g. `basis: 'strip_trial_low_confidence'` with a wider band) so a trial started early and read at day 300 can still produce a `varietyId` (or a `recommendedVarietyId` with a confidence label) before year end; alternatively allow `moderate` for a decision.
- `src/farmbench/engine/strip-trials.ts#stripTrialYearHarvestDay`: consider making a trial started before the planting window return its first result earlier in the same season, or allow `get_trial_results` to expose a provisional mid-season estimate on the current year's stand rather than waiting for day 300.
- Wire the `state.stripTrials[].varietyId` seam into a real decision: have `get_crop_guide`/`get_seed_population_guide` surface the recommended variety, and have `plant_field` accept (or default to) the recommended variety when no explicit variety is supplied, so the trial result reaches a settled input.
- `src/farmbench/tools/registry/info-economy.ts#get_trial_results` (order 82.5): the read-only schema drops `fieldId` because the description never names a field (see finding F3). Add "field" to the description or declare `fieldId` in an explicit inputSchema so the documented filter is callable.
- `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`: price the trial offer before the first trial (see stage 01).
