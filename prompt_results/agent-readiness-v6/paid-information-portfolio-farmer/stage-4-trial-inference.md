# Stage 4 - Trial inference

Verdict: **Partially functional**.

Goal: a strip trial produces a state-bound confidence interval the agent can use in a real input decision.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tools | `run_strip_trial` (`src/farmbench/tools/registry/info-economy.ts`, order 82), `get_trial_results` (82.5), `get_strip_trials` (`info-value.ts`) | source-verified |
| Handler | `createStripTrialRecord` (`src/farmbench/engine/strip-trials.ts:88`), priced at `STRIP_TRIAL_BASE_FEE_CENTS` 5,000 + per-acre-replicate; requires `STRIP_TRIAL_MIN_REPLICATES` 2 and 1-3 years | source-verified |
| Estimate | `stripTrialEstimate` (`strip-trials.ts:173`) - pools per-year B-A differences, 80% interval at 1.2816 SE, confidence high/moderate/low/none | source-verified |
| Night settlement | `stripTrialSettlementDue` (`:277`) and `settleStripTrialsNight` (`:329`), called from `src/farmbench/engine/finance-system.ts:189` | source-verified |
| Decision | `stripTrialVarietyDecision` (`:249`) sets `recommendedVarietyId` (`:353`), mirrored to `state.stripTrials[].varietyId` (`:381`) | source-verified |
| Consumer of the decision | **none** - `recommendedVarietyId` appears only inside `strip-trials.ts`; `get_trial_results`/`get_strip_trials` project estimates, not a planting or purchase default | source-verified |
| Observation | trial estimates on the info-value and info-economy readouts | source-verified |
| Ledger | trial fee is charged by the handler (published fee constants) | source-verified |

## Gate results

- Exposed: pass.
- Reachable: pass - cash and a field are the inputs.
- Executed: pass - records persist; Night settles completed years.
- Effective: **partial** - the CI is computed and persisted, but the recommendation enters no priced decision; the agent must manually carry `varietyId` into `plant_field`/`order_input` (F110-03).
- Observable: pass - confidence band and variety decision are published.
- Settled/durable: pass - state-bound under `state.stripTrials`, validated by `assertStripTrials` in `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:74`.
- Repeatable: **partial** - an identical trial can be started again on the same field/day (id is count-based `TRIAL-<year>-<day>-<n>`), so a conclusion can be re-bought (F110-04).

Findings: F110-03 (High), F110-04 (Low).
