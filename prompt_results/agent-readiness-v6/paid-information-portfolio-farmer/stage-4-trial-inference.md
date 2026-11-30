# Stage 4 — Trial inference

**Verdict:** Fully functional. A strip trial is state-bound, settles after the crop year, produces a published 80% confidence interval, and feeds a bounded variety decision; it cannot be replayed for a second conclusion.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Trial creation/cost | `src/farmbench/engine/strip-trials.ts#createStripTrialRecord:66`, `#stripTrialCostCents:38` | source-verified | pass |
| Confidence interval | `strip-trials.ts#stripTrialEstimate:151`; `get_trial_results` (`info-economy.ts:912-930`) | source-verified | pass |
| State-bound decision | `strip-trials.ts#stripTrialVarietyDecision:227`, caller `#settleStripTrialsNight:320` | source-verified | pass |
| One settlement | `strip-trials.ts#settleStripTrialRecord:266`, `#stripTrialSettlementDue:255` | source-verified | pass |

## Complete trace

- **Exposed:** `run_strip_trial`/`get_trial_results` registered once.
- **Reachable:** requires acres/replicates, cash and owner hours; unique trial id.
- **Executed:** trial settles after the year into a state-bound estimate with CI.
- **Effective:** the decision is wired into the Night settlement, not just displayed.
- **Observable/recoverable:** results disclose estimate + 80% interval; enabling tool for new trial.
- **Settled/durable:** one settlement per trial; no replay.
- **Repeatable/economical:** a new season needs a new trial.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `record_marketing_plan` (coherence-only), `submit_forecast`, `publishedSensorNoiseMultiplier`, `settleStripTrialsNight`. Historical stage analysis above is retained.
