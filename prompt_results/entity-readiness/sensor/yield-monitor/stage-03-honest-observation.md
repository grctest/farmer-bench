# Honest observation — Yield monitor (`yield_monitor`) — current-source re-audit

**Stage bottom line: PASS.** Entity: `yield_monitor` installed sensor (field device, 42,000¢, noise 0.6, 120-acre scope, 3,650-day life). Findings carried: RESOLVED-S2.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | sensorNoiseMultiplier:161-174, scoutingSensorMultiplier:189-201, sensorKindsForFocus:177-186 | source-verified (structure) |
| Reachable | covered by trace fact 2 | sensorNoiseMultiplier(info.sensors, ['field_sensor'], field.id, current), info-economy.ts:832-843, strip-trials.ts:395 | source-verified (structure) |
| Executed | covered by trace fact 3 | stripTrialEstimate:151-212, trialYearResult:371-440 | source-verified (structure) |
| Effective | structural facts only; runtime not re-probed | stripTrialEstimate:151-212, trialYearResult:371-440 | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | stripTrialEstimate:151-212, trialYearResult:371-440 | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | stripTrialEstimate:151-212, trialYearResult:371-440 | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | stripTrialEstimate:151-212, trialYearResult:371-440 | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below.

## Complete trace

1. `sensorNoiseMultiplier:161-174` multiplies active device multipliers of the requested kinds for the matching field and clamps to `[0.15, 1]`; `scoutingSensorMultiplier:189-201` maps focus `stand` to `field_sensor` (`sensorKindsForFocus:177-186`).
2. Strip-trial setup takes `sensorNoiseMultiplier(info.sensors, ['field_sensor'], field.id, current)` (`info-economy.ts:832-843`); `strip-trials.ts:395` scales plot error by `0.08 × noiseMultiplier`.
3. `stripTrialEstimate:151-212` publishes only noisy means, standard error and an 80% band; `trialYearResult:371-440` never publishes the hidden per-field yield draw (RESOLVED-S2).

## Verdict for this stage

PASS. All mechanics above are source-verified; runtime behavior was not re-probed.
