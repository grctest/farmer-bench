# Stage 2 — Install and binding

Verifies one gauge binds to one real field with a unique id and unbound/duplicate installs fail non-destructively.

| Claim | Evidence | Class |
|---|---|---|
| Field device | `coverageAcres: 80` (`info-sensors.ts:41`); `sensorAppliesToField:111-116` rejects null field | source-verified |
| Handler validates field | `buy_sensor:301-312` returns `UNKNOWN_FIELD` before cash debit | source-verified |
| Unique id + expiry | `createInstalledSensor:119-142` stamps id from clock/sequence, 1,825-day expiry from catalog | source-verified |
| Cap and funds gate | `MAX_SENSORS` at `:314`, `INSUFFICIENT_FUNDS` at `:322` | source-verified |
| Public state kind alias | `toSensorState:36-37` maps `rain_gauge` → `soil_moisture` (RG-02) | source-verified |

**Trace:** `buy_sensor` → real-field check → `createInstalledSensor` → state write.
**Verdict:** PASS (binding), with the kind alias noted for stage 3.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **install binding**, the current source is partially functional: `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`. The open item on this stage is MD-01/YM-02 (Duplicate active-sensor installs are not refused). No runtime provider or full test suite was run.
