# Stage 5 — Settlement and recurrence

Verifies purchase posts one cash expense, the residual prices the installed device without minting, and NAV persists once.

| Claim | Evidence | Class |
|---|---|---|
| One cash expense | `buy_sensor:346-355` calls `payCash` once | source-verified |
| Residual at/below cost | `sensorResidualCents('soil_moisture')` = 18,000¢ catalog cost (`info-sensors.ts:226-234`) | source-verified |
| NAV counts once | `engine/scoring.ts#sensorCapitalCents:232-238` iterates `state.sensors` with `active` flag | source-verified |
| Direct-kind gap | `sensorResidualCents('field_sensor')` = 0 because the alias map lacks the installed kind — RG-03 | source-verified |
| Persistence | 1,825-day expiry on the 365-day calendar; invariants bound sensing state | source-verified |

**Trace:** `buy_sensor` → cash → public sensor state (`soil_moisture`) → NAV residual once.
**Verdict:** PASS with RG-03.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **settlement recurrence**, the current source is partially functional: `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`. The open item on this stage is MD-01/YM-02 (Duplicate active-sensor installs are not refused). No runtime provider or full test suite was run.
