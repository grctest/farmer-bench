# Stage 4 — Noise tightening

**Question:** does `sensorNoiseMultiplier` actually drop once the sensor is owned?

**Source-verified — yes.** `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` (lines 161-174) multiplies the `noiseMultiplier` of every active sensor matching the requested kinds and field, clamped to `[0.15, 1]`. A `farm_weather_station` has catalog multiplier 0.5, a `soil_moisture_probe` 0.62, a `rain_gauge` 0.72.

**Live consumers:**

- `src/farmbench/tools/registry/info-economy.ts#scout_field_visit` (line 585) computes `sensorMultiplier` from `info.sensors` for the focus's sensor kinds, multiplies it with `scoutingSubscriptionMultiplier`, floors at 0.15 and passes it into `createScoutingRecord` (line ~600). The returned noisy `observation` and `record` therefore genuinely change with ownership.
- `src/farmbench/tools/registry/info-advice.ts:430-435` uses `weatherSensorMultiplier`/`marketSensorMultiplier` for weather and price topics; those helpers are thin wrappers over `sensorNoiseMultiplier` (`info-sensors.ts:204-216`).
- `get_sensors` reports the active records (stage 1).

**Verdict:** functional. The only observation gap is that `get_sensors` does not publish the resulting multiplier (stage 1). No separate finding here.
