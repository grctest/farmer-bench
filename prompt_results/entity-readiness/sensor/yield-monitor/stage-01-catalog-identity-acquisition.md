# Catalog identity and acquisition — Yield monitor (`yield_monitor`) — current-source re-audit

**Stage bottom line: PASS.** Entity: `yield_monitor` installed sensor (field device, 42,000¢, noise 0.6, 120-acre scope, 3,650-day life). Findings carried: none.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | engine/info-sensors.ts#SENSOR_CATALOG:34-95, :60-70 | source-verified (structure) |
| Reachable | covered by trace fact 2 | tools/registry/info-economy.ts#get_sensors:382, buy_sensor:260-377, sensorDefinition:102, :270-281 | source-verified (structure) |
| Executed | covered by trace fact 3 | :321, :322-352 | source-verified (structure) |
| Effective | structural facts only; runtime not re-probed | :321, :322-352 | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | :321, :322-352 | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | :321, :322-352 | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | :321, :322-352 | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below.

## Complete trace

1. `engine/info-sensors.ts#SENSOR_CATALOG:34-95` contains exactly one `yield_monitor` row (`:60-70`): 42,000¢, `field_sensor`, 120 acres, 3,650-day life, noise 0.6.
2. `tools/registry/info-economy.ts#get_sensors:382` lists the catalog; `buy_sensor:260-377` resolves the id through `sensorDefinition:102` and returns `UNKNOWN_ID` with available ids for a forged id (`:270-281`).
3. Price is handler-derived (`sensor.costCents × quantity`, `:321`); there is no caller price argument, cash and owner-hour checks precede a single `payCash` posting (`:322-352`).

## Verdict for this stage

PASS. All mechanics above are source-verified; runtime behavior was not re-probed.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **catalog identity acquisition**, the current source is partially functional: `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`. The open item on this stage is MD-01/YM-02 (Duplicate active-sensor installs are not refused). No runtime provider or full test suite was run.
