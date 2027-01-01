# 06 — Sensor noise

## Scope

Confirm `sensorNoiseMultiplier` reaches an installed sensor and affects the
imagery reading's confidence (and the noise draw), including expiry.

## What the docs promise

- `lat.md/information-programs.md#Sensors and subscriptions`:
  `SENSOR_CATALOG` defines hardware, `createInstalledSensor` installs it,
  `sensorNoiseMultiplier` reduces error, the product is clamped to a 0.15
  floor, and hardware never exposes engine truth.
- `lat.md/crops.md#Precision imagery and decision support`: purchased imagery
  is noisy and bounded with published `confidence`.

## What the code does (source-verified)

- `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` (line 34) publishes
  five devices; `farm_weather_station` has `noiseMultiplier: 0.5`,
  `lifetimeDays: 3650`.
- `src/farmbench/engine/info-sensors.ts#activeSensors` (line 174) keeps
  sensors where `infoNotExpired` is true (inclusive expiry day).
- `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` (line 203)
  multiplies the active matching sensors and clamps to 0.15..1; it is reached
  by `weatherSensorMultiplier` (line 252),
  `scoutingSensorMultiplier` (line 237) and `marketSensorMultiplier`
  (line 264).
- Live callers: `engine/imagery.ts:171` (`weatherSensorMultiplier` inside
  `orderImagery`), `tools/registry/info-economy.ts:760` (scouting) and `:1063`
  (strip trials), `engine/observe.ts:5686` (observation `sensorCoverage`
  weather/market multipliers), `tools/registry/observe.ts:611` (weather
  forecast fidelity).
- `orderImagery` sets
  `noiseScale = baseNoise * (1 + cloudRisk) * sensorMultiplier` (line 175) and
  `confidence = max(0.1, 1 - noiseScale * 2)` (line 193). The same
  `noiseScale` scales the three `normal` draws for vigour, moisture, nitrogen.
- Only `weather_station` sensors affect imagery noise; a `soil_probe` or
  `field_sensor` does not (its kinds are used by scouting/trials, not
  `weatherSensorMultiplier`). This split is not stated in
  `lat.md/crops.md`.

## Probe evidence (`--seed 1`)

`probes/probe-05-sensor-noise.seed1.ts` (output
`probe-05-sensor-noise.seed1.out`), fresh run:

| State | Satellite confidence | Values (vigour / moisture / nitrogen) |
|---|---|---|
| no sensor | 0.808 | 0.030 / 1.000 / 0.529 |
| after `buy_sensor(farm_weather_station)` | 0.904 | 0.015 / 1.000 / 0.540 |
| + `buy_sensor(soil_moisture_probe, F-001)` | 0.904 | 0.015 / 1.000 / 0.540 |

- `weatherSensorMultiplier` = 1 before, 0.5 with the station, 0.5 on the
  sensor's expiry day, 1 after expiry (year 12 day 1). `allKindsNow` (weather
  + soil probe) = 0.31, but only the 0.5 weather factor enters imagery.
- `get_sensors` lists both installed sensors and `expired: 0`; the observation
  `info.sensorCoverage` reports `weatherNoiseMultiplier: 0.5`.
- **F2 (Low): same-phase re-order correlation.** Ordering the same product
  twice on the same field in the same phase returns identical values (the
  third order above equals the second) because the `normal` coordinate
  (`engine/imagery.ts:182–190`) is `(seed, 'imagery', day, phase, index)` with
  no product or order index. Paying for a second order in the same phase buys
  the same reading.
- **F5 (Low): purchase noise avenue.** A purchased `soil_moisture_probe`
  (0.62) leaves imagery confidence untouched; an agent following the catalog
  description ("reduced sampling error") may expect otherwise. The docs and
  tool description should state that imagery fidelity reads only the farm
  weather station.

## Verdict

**Pass with minor defects.** `sensorNoiseMultiplier` has a live imagery
caller, an installed sensor reaches the reading and its confidence (0.808 →
0.904), and expiry is honoured inclusively. The same-phase identical draw
(**F2**) and the undocumented sensor-kind split (**F5**) are low-severity.



## Post-fix status (2026-12-31)

F2 and F5 are fixed. Sequential same-phase orders now draw independent values
(product + sequence in the RNG coordinate), and the imagery noise path is
documented as farm-weather-station-only in `lat.md/crops.md` and the
`order_imagery` tool description. Post-fix probe-05 confirms distinct values
and unchanged 0.808 → 0.904 confidence under the weather station.
