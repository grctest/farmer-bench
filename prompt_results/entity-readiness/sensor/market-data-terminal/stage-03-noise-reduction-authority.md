# Noise reduction authority — Market data terminal (`market_terminal`) — current-source re-audit

**Stage bottom line: PASS.** Entity: `market_terminal` installed sensor (farm-wide, 12,000¢, noise 0.7, 1,825-day life). Findings carried: RESOLVED-S2.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | marketSensorMultiplier:212-217, sensorNoiseMultiplier(sensors, ['market_terminal'], null, current), info-sensors.ts:167-171 | source-verified (structure) |
| Reachable | covered by trace fact 2 | info-advice.ts:462-486 | source-verified (structure) |
| Executed | covered by trace fact 3 | see trace | source-verified (structure) |
| Effective | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | see trace | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below.

## Complete trace

1. `marketSensorMultiplier:212-217` calls `sensorNoiseMultiplier(sensors, ['market_terminal'], null, current)`, so only farm-wide market devices count and all other kinds are skipped (`info-sensors.ts:167-171`).
2. `info-advice.ts:462-486` applies it only to `topic === 'price'` and clamps the product with subscription/quality/risk factors to `[0.15, 1]`; no caller override is accepted.
3. `adviceObservation` publishes a bounded noisy value and error band, never the hidden engine price (RESOLVED-S2 in findings).

## Verdict for this stage

PASS. All mechanics above are source-verified; runtime behavior was not re-probed.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **noise reduction authority**, the current source is partially functional: `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`. The open item on this stage is MD-01/YM-02 (Duplicate active-sensor installs are not refused). No runtime provider or full test suite was run.
