# Stage 2 — Farm-wide binding

Verifies one station installs with a unique id and farm-wide focus, not field-bound like a probe.

| Claim | Evidence | Class |
|---|---|---|
| Farm-wide definition | `coverageAcres: null` (`info-sensors.ts:77`) | source-verified |
| No field required | `buy_sensor:291-300` requires `field_id` only when `coverageAcres !== null` | source-verified |
| Helper accepts null field | `sensorAppliesToField:111-116` returns true for `coverageAcres === null` regardless of fieldId | source-verified |
| Unique id + expiry | `createInstalledSensor:119-142` stamps `SEN-farm_weather_station-<year>-<day>-<seq>`, 3,650-day expiry from catalog | source-verified |
| Public state kind preserved | `tools/registry/info-records.ts#toSensorState:30-32` maps `weather_station` → `weather_station` (unlike market terminal/gauge aliases) | source-verified |

**Trace:** `buy_sensor` (no field) → `createInstalledSensor` → `state.sensors` with null `fieldId` → all-field consumers.
**Verdict:** PASS.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **farm wide binding**, the current source is fully functional at the source-wiring level: `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`. The entity-level caveat (MD-01/YM-02 (Duplicate active-sensor installs are not refused)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
