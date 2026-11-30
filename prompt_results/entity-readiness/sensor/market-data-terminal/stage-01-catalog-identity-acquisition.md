# Catalog identity and acquisition — Market data terminal (`market_terminal`) — current-source re-audit

**Stage bottom line: PASS.** Entity: `market_terminal` installed sensor (farm-wide, 12,000¢, noise 0.7, 1,825-day life). Findings carried: none.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | engine/info-sensors.ts#SENSOR_CATALOG:34-95, :84-94, coverageAcres: null | source-verified (structure) |
| Reachable | covered by trace fact 2 | info-economy.ts:260-377, sensorDefinition:102, :270-281, :321 | source-verified (structure) |
| Executed | covered by trace fact 3 | :291-300, :322-352 | source-verified (structure) |
| Effective | structural facts only; runtime not re-probed | :291-300, :322-352 | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | :291-300, :322-352 | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | :291-300, :322-352 | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | :291-300, :322-352 | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below.

## Complete trace

1. `engine/info-sensors.ts#SENSOR_CATALOG:34-95` has exactly one `market_terminal` row (`:84-94`): 12,000¢, `market_terminal`, `coverageAcres: null` (farm-wide), 1,825 days, noise 0.7.
2. `buy_sensor` (`info-economy.ts:260-377`) resolves via `sensorDefinition:102`; a forged id returns `UNKNOWN_ID` with available ids (`:270-281`), and price is `sensor.costCents × quantity` (`:321`) with no caller price.
3. The farm-wide device passes the field-requirement branch because `coverageAcres === null` (`:291-300`); cash/hour checks and a single `payCash` precede persistence (`:322-352`).

## Verdict for this stage

PASS. All mechanics above are source-verified; runtime behavior was not re-probed.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **catalog identity acquisition**, the current source is partially functional: `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`. The open item on this stage is MD-01/YM-02 (Duplicate active-sensor installs are not refused). No runtime provider or full test suite was run.
