# Decision reach — Yield monitor (`yield_monitor`) — current-source re-audit

**Stage bottom line: PARTIAL (YM-01).** Entity: `yield_monitor` installed sensor (field device, 42,000¢, noise 0.6, 120-acre scope, 3,650-day life). Findings carried: YM-01.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | info-economy.ts:832-903, engine/strip-trials.ts#settleStripTrialsNight:303-368, stripTrialVarietyDecision:227-252 | source-verified (structure) |
| Reachable | covered by trace fact 2 | info-economy.ts:598-632 | source-verified (structure) |
| Executed | covered by trace fact 3 | info-advice.ts:462-467 | source-verified (structure) |
| Effective | structural facts only; runtime not re-probed | info-advice.ts:462-467 | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | info-advice.ts:462-467 | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | info-advice.ts:462-467 | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | info-advice.ts:462-467 | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below.

## Complete trace

1. `info-economy.ts:832-903` returns the noisy `stripTrialEstimate` from trial setup; `engine/strip-trials.ts#settleStripTrialsNight:303-368` computes `stripTrialVarietyDecision:227-252` and mirrors `recommendedVarietyId` onto the public `state.stripTrials` seam.
2. `scout_field_visit` focus=stand passes the monitor multiplier into `createScoutingRecord` (`info-economy.ts:598-632`), so a real observation changes.
3. YM-01: `get_advice topic='yield'` sets `sensorMultiplier = 1` (`info-advice.ts:462-467`), so the advertised per-pass yield read does not use the device.

## Verdict for this stage

PARTIAL (YM-01). All mechanics above are source-verified; runtime behavior was not re-probed.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **decision reach**, the current source is partially functional: `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`. The open item on this stage is MD-01/YM-02 (Duplicate active-sensor installs are not refused). No runtime provider or full test suite was run.
