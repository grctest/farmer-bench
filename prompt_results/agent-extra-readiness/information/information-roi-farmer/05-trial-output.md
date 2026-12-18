# Stage 5 — Trial output

**Question:** does `stripTrialEstimate` produce a result that reaches a real practice or input decision?

Docs: `lat.md/precision-agronomy.md#Strip trials`, `lat.md/finance-night.md#Night finance internals#Settlement trust boundaries`, `lat.md/tools.md#Observations`.

## What works

- `src/farmbench/engine/strip-trials.ts#stripTrialEstimate` pools only completed years (strictly before `yearIndex`), computes B−A mean, standard error and an 80% interval; confidence is `high` only at 3 years with `SE < 0.5*|mean|`, `moderate` at 2, `low` at 1, `none` before a result.
- `stripTrialVarietyDecision` publishes a winner only when confidence is `high` and the interval excludes zero.
- The decision is settled onto state Nightly. Live caller chain: `src/farmbench/engine/finance-system.ts#createFinanceSystem` (L189) → `settleStripTrialsNight` (`strip-trials.ts` L329–L394) → `settleStripTrialRecord` + `stripTrialVarietyDecision(stripTrialEstimate(...))` → `infoNetwork.stripTrials[].recommendedVarietyId` and `state.stripTrials[].varietyId`, with status `complete` once the horizon is reached.
- The estimate is agent-visible before settlement: `run_strip_trial` returns `data.estimate` (`info-economy.ts` L1052), `get_trial_results` and `get_strip_trials` (alias in `info-value.ts`) return fresh `stripTrialEstimate` output, `get_value_of_information` includes `trialEstimates`, and `stripTrialAlerts` emits an enabling-tool hint `get_trial_results` into the observation.

## What is broken / missing for an AI agent

- **No settlement consumer reads the winner.** Repo-wide grep shows `state.stripTrials` is written by `settleStripTrialsNight` and `run_strip_trial`, and read only by `state/invariants-sensing-marketing-water.ts#assertStripTrials` and the two info tools; no planting, input or marketing handler reads `stripTrials[].varietyId` or `recommendedVarietyId`. `src/farmbench/tools/registry-work-order-planting.ts` resolves `varietyEffect.varietyId` from caller/catalog input, not from the trial. So the paid trial's payoff is a text field in `data`; it never becomes a changed practice/input at settlement unless the agent manually retypes the winner into `plant_field`.
- `toStripTrialState` (`info-records.ts` L107–L120) writes `varietyId: trial.varietyB` at creation, before any evidence exists; a reader that does not check `status`/`seasonsObserved` could mistake the challenger for a recommendation.
- The enabling hint on `stripTrialAlerts` is `get_trial_results`, not the action that would use the result (`plant_field`). There is no single-tool path from "trial says B wins" to "plant B".

## How to fix

1. In `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, when the caller omits a variety and a completed high-confidence trial exists for that field/crop/year, default `varietyId` from `state.stripTrials[].varietyId` and annotate the result with `basis: 'strip_trial_high_confidence'`, `trialId` and `enablingTool: 'plant_field'`. Keep caller-supplied varieties authoritative.
2. In `stripTrialAlerts`, add a second hint `enablingTool: 'plant_field'` once `status === 'complete'`, and make `toStripTrialState` leave `varietyId` undefined until a decision exists (or label its current value `candidateVarietyId`).
3. Add a fixed-seed counterfactual that plants the trial winner vs the control variety and publishes the NAV/cash delta (see stage 8).

No runtime probe was run; this stage is source-verified only.
