# Stage 3 — Honest error band

Verifies the published accuracy tightens weather/forecast bands from station state, never the hidden weather draw.

| Claim | Evidence | Class |
|---|---|---|
| Catalog accuracy | `noiseMultiplier: 0.5` (`info-sensors.ts:79`) | source-verified |
| Honest weather path | `weatherSensorMultiplier:204-209` → `sensorNoiseMultiplier:161-174` multiplies the installed raw multiplier (0.5), clamped to 0.15 | source-verified |
| Live weather consumers | `tools/registry/info-advice.ts:464-475` (published forecast band), `tools/registry/observe.ts:528`, `engine/imagery.ts:171-177` (noise scale) | source-verified |
| Moisture path degrades it | `toSensorState:47` sets `accuracy = 1 − 0.5 = 0.5`; `sensor-irrigation.ts#moistureNoiseMultiplier:59` returns `1.2 − 0.5 + 0 = 0.7` — WST-01 | source-verified |
| Scouting focus includes station | `sensorKindsForFocus('moisture')` returns `['weather_station','soil_probe']` (`info-sensors.ts:181`) and is consumed at `field-work.ts:555` | source-verified |
| NAV residual | `sensorResidualCents('weather_station')` = 65,000¢ catalog cost (`info-sensors.ts:228-234`) | source-verified |

**Trace:** installed station → raw multiplier on weather/imagery/advice; → inverted accuracy on moisture advice (degraded). Hidden weather truth is never published.
**Verdict:** PARTIAL — WST-01.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **error band**, the current source is fully functional at the source-wiring level: `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`. The entity-level caveat (MD-01/YM-02 (Duplicate active-sensor installs are not refused)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
