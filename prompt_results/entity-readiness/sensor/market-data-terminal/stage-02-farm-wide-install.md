# Farm-wide install — Market data terminal (`market_terminal`) — current-source re-audit

**Stage bottom line: PARTIAL (MD-01).** Entity: `market_terminal` installed sensor (farm-wide, 12,000¢, noise 0.7, 1,825-day life). Findings carried: MD-01.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | createInstalledSensor:119-142, fieldId: null | source-verified (structure) |
| Reachable | covered by trace fact 2 | toSensorState:28-50, sensorId: 'market_terminal' | source-verified (structure) |
| Executed | covered by trace fact 3 | info-economy.ts:282-289, info-sensors.ts:173 | source-verified (structure) |
| Effective | structural facts only; runtime not re-probed | info-economy.ts:282-289, info-sensors.ts:173 | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | info-economy.ts:282-289, info-sensors.ts:173 | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | info-economy.ts:282-289, info-sensors.ts:173 | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | info-economy.ts:282-289, info-sensors.ts:173 | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below.

## Complete trace

1. `createInstalledSensor:119-142` stores `fieldId: null` for the terminal and derives a unique id and expiry from catalog lifetime.
2. `toSensorState:28-50` maps the device to public kind `imagery` while retaining `sensorId: 'market_terminal'`.
3. MD-01: no one-per-farm guard; `quantity` 1..10 is accepted (`info-economy.ts:282-289`) and stacked multipliers multiply toward the 0.15 floor (`info-sensors.ts:173`).

## Verdict for this stage

PARTIAL (MD-01). All mechanics above are source-verified; runtime behavior was not re-probed.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **farm wide install**, the current source is partially functional: `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`. The open item on this stage is MD-01/YM-02 (Duplicate active-sensor installs are not refused). No runtime provider or full test suite was run.
