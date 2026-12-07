# Stage 4 - Decision reach

The noisy yield view feeds a real decision: strip-trial variety comparison and field scouting,
whose pooled estimate can recommend a variety the agent can then plant.

## Evidence matrix

| Gate | Result | Evidence (file:line) | Evidence class |
| --- | --- | --- | --- |
| Exposed - trial tool | Pass | `run_strip_trial` (info-economy.ts:829), `get_trial_results` (:1024) | source-verified |
| Reachable | Pass | phase `*`, observe domain; field must exist, two registered varieties, cash and hours guards, info-economy.ts:842-989 | source-verified |
| Executed - record | Pass | `createStripTrialRecord` with `noiseMultiplier`, info-economy.ts:956-975 | source-verified |
| Executed - settlement | Pass | `settleStripTrialsNight` -> `settleStripTrialRecord` at year boundary, strip-trials.ts (Night section) | source-verified |
| Effective - estimate | Pass | `stripTrialEstimate` returns noisy means, SE, 80% CI, confidence, strip-trials.ts:174-229 | source-verified |
| Effective - decision | Pass | `stripTrialVarietyDecision` requires high confidence and CI excluding 0, strip-trials.ts:230-...; written to `recommendedVarietyId`, strip-trials.ts (settle) | source-verified |
| Effective - agent consumes | Advisory | recommendation surfaces via `get_trial_results`; no automatic planting hook (grep found no consumer outside strip-trials.ts) | source-verified |
| Observable | Pass | `get_trial_results` and `stripTrialAlerts` with `enablingTool`, strip-trials.ts alert section | source-verified |
| Recoverable | Pass | `UNKNOWN_ID`, `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS`, `NO_OPERATOR`, `LIMIT_REACHED` | source-verified |
| Economical | Not verified | no fixed-seed run performed | historical/not probed |

## Trace

- Public tool/action: `run_strip_trial` (action `run_trial`), `get_trial_results`.
- Registration/availability: phase `*`, no predicate.
- Handler: info-economy.ts:829-1018 and :1030-1053.
- Engine mutation: `createStripTrialRecord`; Night `settleStripTrialsNight` writes
  `settledResults`, `settledAnnualMeanDifference`, `recommendedVarietyId`,
  `decisionAnnualMeanDifference`, and mirrors to `state.stripTrials`.
- Scheduler/Night caller: `settleStripTrialsNight`.
- Persisted state/invariants: `infoNetwork.stripTrials` and `state.stripTrials`;
  `assertStripTrials` (invariants-sensing-marketing-water.ts:74).
- Observation/alert: `stripTrialAlerts`, `get_trial_results`.
- Ledger/NAV: setup fee through `payCash`, info-economy.ts:990-994.
- Symbols: `stripTrialEstimate`, `stripTrialVarietyDecision`, `settleStripTrialsNight`,
  `trialYearResult`.
- Evidence class: source-verified; runtime not re-probed.

## Notes

Decision reach is real but advisory: the monitor makes the trial estimate more precise, the
trial recommends a variety, and the agent must choose to act on it. There is no automatic
variety-selection consumer, which is acceptable for an advisory signal but means the "economic
result" cannot be claimed without a run. The trial's underlying yield is a seeded synthetic model
(strip-trials.ts:447-463), so the monitor refines a modelled signal rather than the canonical
harvest truth - intentional (it keeps hidden yield out of the observation) and noted, not filed
as a defect.
