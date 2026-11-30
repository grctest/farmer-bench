# Stage 3 — Honest error band

Verifies the published accuracy sharpens scouting and carries a NAV-safe residual, with a scope consistent with the focus map.

| Claim | Evidence | Class |
|---|---|---|
| Catalog band | `noiseMultiplier: 0.72` (`info-sensors.ts:43`) | source-verified |
| Scouting multiplier honest | `sensorNoiseMultiplier:161-174` uses the installed raw 0.72 for `field_sensor` | source-verified |
| Focus map excludes moisture | `sensorKindsForFocus:177-186` maps pest/weed/stand → `['field_sensor']`, moisture → `['weather_station','soil_probe']` | source-verified |
| Moisture advice degrades it | `toSensorState:36-37,47` maps gauge → `soil_moisture` with `accuracy = 0.28`; `sensor-irrigation.ts#moistureNoiseMultiplier:40-47` includes `soil_moisture` and computes `1.2 − 0.28 = 0.92` — RG-01/RG-02 | source-verified |
| Residual via public kind | `sensorResidualCents('soil_moisture')` = 18,000¢ (`info-sensors.ts:226-234`) counted at `scoring.ts:232-238`; direct `'field_sensor'` lookup returns 0 — RG-03 | source-verified |

**Trace:** installed gauge → raw 0.72 for scouting; → aliased `soil_moisture`/0.28 → 0.92 for irrigation advice; → NAV via public kind.
**Verdict:** PARTIAL — RG-01/RG-02/RG-03.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **error band**, the current source is fully functional at the source-wiring level: `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`. The entity-level caveat (MD-01/YM-02 (Duplicate active-sensor installs are not refused)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
