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
