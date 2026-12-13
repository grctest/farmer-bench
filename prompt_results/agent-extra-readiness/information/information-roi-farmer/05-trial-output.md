# Stage 5 - Trial output

Verdict: **partial**. The estimate is published to the agent, but the settled
variety decision is written to a mirror no tool reads.

## What the stage promises

`stripTrialEstimate` produces a result that reaches a real practice or input
decision.

## What the code does

- `src/farmbench/engine/strip-trials.ts#stripTrialEstimate` (172-...): pools the
  per-year B-A differences, builds an 80% interval (+/-1.2816 SE) and grades
  confidence. It is called by `get_trial_results`
  (`src/farmbench/tools/registry/info-economy.ts:1041-1059`), by
  `get_info_network` (159-168) and by `get_value_of_information`
  (`src/farmbench/tools/registry/info-value.ts:148-150`).
- `settleStripTrialsNight` (`strip-trials.ts:326-395`) settles yearly results,
  computes `stripTrialVarietyDecision` (248-271) and mirrors the pooled result
  into `state.stripTrials` (357-390). `stripTrialVarietyDecision` returns a
  winning `varietyId` only at `high` confidence with an interval excluding zero.
- Consumers of `state.stripTrials`: the invariant hub only
  (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts:74`). Seed
  purchase (`src/farmbench/tools/registry/inputs.ts:187-260`) accepts a
  `varietyId` from the caller but never reads the trial mirror.

## What works

- The trial is a real paid experiment: cost, owner hours, plot noise, weather
  draw and multi-year pooling are all implemented
  (`strip-trials.ts`, `lat.md/precision-agronomy.md#Strip trials`).
- The agent can read the estimate and manually choose the winning variety when
  buying seed - the decision is expressible.

## What is missing

- The settled `varietyDecision` (a state-derived "buy variety X") has no
  consumer; it sits in `state.stripTrials` forever. No tool uses it to
  pre-fill or recommend a seed purchase, so the trial's settlement output is
  data-only (IR-02). A 1-year trial also cannot settle before the run ends if
  started late (harvest day 300), so its ROI is often unreachable in a 365-day
  season.

Runtime: **not re-probed**.
