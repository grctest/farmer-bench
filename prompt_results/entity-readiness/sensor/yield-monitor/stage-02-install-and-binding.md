# Install and binding — Yield monitor (`yield_monitor`) — current-source re-audit

**Stage bottom line: PARTIAL (YM-02).** Entity: `yield_monitor` installed sensor (field device, 42,000¢, noise 0.6, 120-acre scope, 3,650-day life). Findings carried: YM-02.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | createInstalledSensor:119-142, :126-128, info-economy.ts:340, :129 | source-verified (structure) |
| Reachable | covered by trace fact 2 | VALIDATION_ERROR(field_id), :291-300, :301-312 | source-verified (structure) |
| Executed | covered by trace fact 3 | info-sensors.ts:173 | source-verified (structure) |
| Effective | structural facts only; runtime not re-probed | info-sensors.ts:173 | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | info-sensors.ts:173 | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | info-sensors.ts:173 | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | info-sensors.ts:173 | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below.

## Complete trace

1. `createInstalledSensor:119-142` requires a field for a field device (`:126-128`), stamps a unique id (`SEN-<sensor>-<year>-<day>-<n>`, `info-economy.ts:340`) and derives expiry from `addInfoDays` (`:129`).
2. `buy_sensor` refuses an unbound field device with `VALIDATION_ERROR(field_id)` (`:291-300`) and an unknown field with `UNKNOWN_FIELD` (`:301-312`).
3. YM-02: no duplicate `sensorId`+`fieldId` guard exists; quantity up to 10 is accepted and stacked multipliers multiply toward the 0.15 floor (`info-sensors.ts:173`).

## Verdict for this stage

PARTIAL (YM-02). All mechanics above are source-verified; runtime behavior was not re-probed.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **install and binding**, the current source is partially functional: `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`. The open item on this stage is MD-01/YM-02 (Duplicate active-sensor installs are not refused). No runtime provider or full test suite was run.
