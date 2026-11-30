# Settlement and recurrence — Yield monitor (`yield_monitor`) — current-source re-audit

**Stage bottom line: PARTIAL (YM-03).** Entity: `yield_monitor` installed sensor (field device, 42,000¢, noise 0.6, 120-acre scope, 3,650-day life). Findings carried: YM-03, RESOLVED-S3.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | info-economy.ts:346-352, toSensorState:28-50 | source-verified (structure) |
| Reachable | covered by trace fact 2 | scoring.ts#sensorCapitalCents:233-239, sensorResidualCents(sensor.kind) | source-verified (structure) |
| Executed | covered by trace fact 3 | info-sensors.ts:144-158 | source-verified (structure) |
| Effective | not re-probed (no authorized runtime probe) | info-sensors.ts:144-158 | source-verified (structure) |
| Observable / recoverable | not re-probed (no authorized runtime probe) | info-sensors.ts:144-158 | source-verified (structure) |
| Settled / durable | not re-probed (no authorized runtime probe) | info-sensors.ts:144-158 | source-verified (structure) |
| Repeatable / economical | not re-probed (no authorized runtime probe) | info-sensors.ts:144-158 | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below.

## Complete trace

1. One purchase posts one cash/ledger entry (`info-economy.ts:346-352`); `toSensorState:28-50` marks the device active with `accuracy = 1 − noiseMultiplier`.
2. `scoring.ts#sensorCapitalCents:233-239` prices active sensors via `sensorResidualCents(sensor.kind)`; the `field_sensor → yield_monitor → 42,000¢` alias chain is verified (YM-03), and equals purchase cost so no value is minted (RESOLVED-S3).
3. Expiry uses `infoNotExpired` on `expiresYearIndex/expiresDay` (`info-sensors.ts:144-158`) on the shared 365-day algebra; expiry removes the device from active reads and from NAV. No runtime year-boundary probe was authorized.

## Verdict for this stage

PARTIAL (YM-03). All mechanics above are source-verified; runtime behavior was not re-probed.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **settlement and recurrence**, the current source is partially functional: `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`. The open item on this stage is MD-01/YM-02 (Duplicate active-sensor installs are not refused). No runtime provider or full test suite was run.
