# Stage 4 - Trial inference

A strip trial produces a state-bound confidence interval the agent can use in a real input decision.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `run_strip_trial`, `get_trial_results` (`info-economy.ts:828-1055`) |
| Reachable | Pass | Requires two registered varieties, cash and owner hours (`info-economy.ts:848-989`) |
| Executed | Pass | `createStripTrialRecord` persists the trial (`info-economy.ts:956-1000`); noise from sensors/subscriptions at `944-955` |
| Effective (CI) | Pass | [[src/farmbench/engine/strip-trials.ts#stripTrialEstimate]] returns an 80% CI and pooled SE (`strip-trials.ts:200-232`) |
| Effective (decision) | **Fail** | Night writes `recommendedVarietyId` ([[src/farmbench/engine/strip-trials.ts#settleStripTrialsNight]] `strip-trials.ts:345-354`), but no planting/purchase handler reads it |
| Observable | Pass | `get_trial_results` and `stripTrialAlerts` name `get_trial_results` |
| Settled | Pass | `settleStripTrialsNight` is called from the Night pass (`finance-system.ts:201`) once per due year |
| Repeatable | Pass | Results settle per year via `lossDeadlineKeys`-style settled result array; cannot replay a year |

## Trace

- Handler: `run_strip_trial` (`info-economy.ts:835-1018`), `get_trial_results` (`1030-1054`).
- Engine mutation: records written to `extendedSystems.infoNetwork.stripTrials` and mirrored to `state.stripTrials` (`info-economy.ts:997-1008`).
- Scheduler/Night: [[src/farmbench/engine/strip-trials.ts#settleStripTrialsNight]] via `finance-system.ts:201`.
- Persisted state: `StripTrialRecord.settledResults`, `recommendedVarietyId`, `decisionAnnualMeanDifference`.
- Consumers of `state.stripTrials[].varietyId`: only invariants (`invariants-sensing-marketing-water.ts:233`) and the value-of-information readout (`info-value.ts:134,182`). No planting handler reads it.
- Ledger/NAV: setup cost debits cash; trial is not an asset in NAV.
- Source symbol: [[src/farmbench/engine/strip-trials.ts#stripTrialVarietyDecision]]. Evidence class: **source-verified**.

The inference itself works; the state-bound decision is a dead end (see F110-01).
