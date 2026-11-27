# Stage 4 — Noise tightening

Does `sensorNoiseMultiplier` actually drop once a sensor is owned, on a live read?

## Intent (docs)

`lat.md/information-programs.md#Sensors and subscriptions` states flatly: `sensorNoiseMultiplier` reduces error. `lat.md/precision-agronomy#Scouting` and the tool descriptions tie sensor coverage to lower observation noise; `lat.md/catalog-domains.md#Water, sensors, and contracts` expects a sensor catalog backing hardware.

## Reality (code + live callers)

`sensorNoiseMultiplier` (`src/farmbench/engine/info-sensors.ts:161-174`) multiplies `noiseMultiplier` of `activeSensors` whose kind/filter and field coverage match, clamped to `[0.15,1]`. Its live caller chain is real and multi-branched:

- `info-sensors.ts:195` ← `scoutingSensorMultiplier` ← `src/farmbench/tools/registry/field-work.ts:23,547` (`scout_field`).
- `info-sensors.ts:208` ← `weatherSensorMultiplier` ← `src/farmbench/tools/registry/observe.ts:15,448` (`get_weather_forecast`) and `src/farmbench/tools/registry/info-advice.ts:11,155` (weather advice).
- `info-sensors.ts:216` ← `marketSensorMultiplier` ← `src/farmbench/tools/registry/info-advice.ts:10,153` (price advice).
- Direct callers `src/farmbench/tools/registry/info-economy.ts:572` (`scout_field_visit`) and `:808` (strip-trial setup).

So the helper is **not** dead code: owning a sensor demonstrably tightens noise on scouting, weather forecast display, advice, and strip trials.

**Observed drops (`--seed 1`):**
- `sensorNoiseMultiplier(infoNetwork.sensors, ['soil_probe'], F-001, day 1)` = `0.62` after one soil probe (before: 1).
- Moisture focus `['weather_station','soil_probe']` = `0.62` after the probe; `0.31` = 0.5 × 0.62 after also buying the weather station.
- `weatherSensorMultiplier` = `0.5` after the weather station.
- `scout_field_visit(focus:'moisture')` returned `sensorMultiplier: 0.31` (and a tightened `record.noiseMultiplier: 0.31` from `scouting.ts`), confirming the tightened value reaches a paid, state-mutating read with a real 2,500¢ cost and 0.75 owner hours.

**But the helper is only one of two noise systems.** `sensorIrrigationAdvice` does not call `sensorNoiseMultiplier`; it calls `moistureNoiseMultiplier` (`src/farmbench/engine/sensor-irrigation.ts:31-61`) on `state.sensors`, which derives a *different* factor from `accuracy`/`drift` (stage 5). The published 0.62 therefore tightens scouting/forecast/advice noise, while the irrigation path tightens by a different amount. `get_sensors` also fails to publish any of these computed multipliers despite its description (stage 1).

## Verdict

Works: for every live caller of `sensorNoiseMultiplier`, ownership lowers the multiplier and the effect reaches paid tools. Broken: the number the agent is told (0.62) is not the number its irrigation advice uses (0.82), and the status surface omits the computed multipliers. See findings F4, F3, F2.
