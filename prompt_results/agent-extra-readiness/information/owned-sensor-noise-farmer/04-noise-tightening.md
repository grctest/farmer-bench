# Stage 4 — Noise tightening

`sensorNoiseMultiplier` and the irrigation-specific multiplier both drop when a sensor is owned. **Works.** [source-verified] [runtime-probed]

- `sensorNoiseMultiplier(sensors, kinds, fieldId, current)` multiplies active matching sensors' `noiseMultiplier`, floor 0.15 (`src/farmbench/engine/info-sensors.ts:160-174`). `weatherSensorMultiplier`/`marketSensorMultiplier` are thin wrappers (`:203-217`).
- `weatherSensorMultiplier(createInstalledSensor('farm_weather_station'), day 10) = 0.5` (catalog multiplier) — probe. [runtime-probed]
- Irrigation path uses `moistureNoiseMultiplier` on `state.sensors`, which derives `accuracy = 1 - noiseMultiplier` and returns `max(0.2, min(1, 1.2 - accuracy + drift))` (`src/farmbench/engine/sensor-irrigation.ts:31-61`); probe soil probe → `0.82` (finding F2).
- Design intent: `lat.md/information-programs.md#Sensors and subscriptions`. [committed-artifact]
