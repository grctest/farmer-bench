# Findings and fixes

Ranked Critical / High / Medium / Low. Every finding cites a file/symbol pair with its live-caller chain. No dispatcher probe is authorized; evidence is source-verified.

## F1 — High — `recalibrate_sensor` is advertised but not a registered tool

- Evidence class: source-verified.
- File/symbol: `SENSOR_RECALIBRATION_ENABLING_TOOL` `src/farmbench/engine/sensor-irrigation.ts:86`; notice `enablingTool` at `:142`; `sensorRecalibrationAction` `:371-391`; `recalibrateSensor` `:286-351`.
- Why: `advanceSensorDriftNight` (called at `src/farmbench/engine/machinery-system.ts:685`) emits `SENSOR_DRIFT_DUE` notices telling the agent to use `recalibrate_sensor`. `rg "recalibrate" src/farmbench` finds no tool entry by that name (the only registered recovery is `recalibrate_equipment` for machines). `sensorRecalibrationAction` has no caller. The agent is sent to a dead end and cannot spend the priced 3,500 cents.
- Exact fix: register a `recalibrate_sensor` tool in an info registry that takes `sensorId`, calls `sensorRecalibrationAction(state, sensorId)?.recalibrate(state, state.clock)`, and returns its result; or change the notice to point at an existing tool and remove the action. Also wire `sensorRecalibrationAction` into the `get_sensors` readout so the price is discoverable.
- Positive regression scenario: after enough Night ticks a drift notice appears, `recalibrate_sensor` succeeds, cash falls by 3,500, `drift` falls, and the next `get_sensors` shows the new drift.
- Negative regression scenario: an unknown or inactive sensor returns a clean error and no cash is charged; no notice names a nonexistent tool.

## F2 — High — Sensor drift and recalibration never change moisture advice

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (`:162-193`, fallback `:187-190`); `#advanceSensorDriftNight` (`:96-150`); `#recalibrateSensor` (`:286-351`).
- Why: The multiplier uses `publishedSensorNoiseMultiplier(sensor.sensorId) ?? ... sensor.accuracy`. Every catalog sensor has a published multiplier (`src/farmbench/engine/info-sensors.ts:101-105`), so the stored `accuracy` (which recalibration raises) and `drift` are never read for moisture advice. The drift loop that runs every Night (`machinery-system.ts:685`) therefore has no effect on `sensorIrrigationAdvice` (`sensor-irrigation.ts:203`), and the paid recovery is cosmetic.
- Exact fix: fold drift/accuracy into the effective factor, e.g. `base = published ?? 1; effective = clamp(base * (1 + drift) * (1 - (1 - accuracy) * k))`, or apply drift as an explicit multiplier after the published value. Add a unit test that drift > 0 raises the multiplier and recalibration lowers it.
- Positive regression scenario: same field/seed, drift 0 vs drift 0.4 gives a strictly larger `errorMm` and a different `advisedMm`; after recalibration the multiplier returns toward the drift-0 value.
- Negative regression scenario: with no sensors the multiplier is 1 and advice is unchanged; two sensors still stack with the 0.15 floor.

## F3 — Medium — Sensor-tightened forecasts do not reach the work-order gates

- Evidence class: source-verified.
- File/symbol: tightening only in `src/farmbench/tools/registry/observe.ts:557-568` and `src/farmbench/tools/registry/info-advice.ts:187-211`; direct calls at `src/farmbench/tools/registry-work-order-harvest.ts:220` and `field-work-advisory.ts:198`.
- Why: An owned weather station narrows the band the agent sees, but the gates that decide whether work is allowed call `forecastWeatherWithConfidence` without the sensor multiplier. The paid fidelity does not change the actual decision.
- Exact fix: pass the owned-sensor multiplier into the gate call sites (or expose a `forecastForDecision(state, seed, ...)` helper that applies `weatherSensorMultiplier`) so gates and reads share one tightened forecast.
- Positive regression scenario: with a weather station owned, a marginal forecast that previously blocked a work order now allows it (or vice versa) deterministically; without it the outcome is unchanged.
- Negative regression scenario: no sensor still yields the current gate behaviour.

## F4 — Low — `buildObservation` does not surface owned sensors, noise multipliers or the sensor NAV line

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/observe.ts` infoView `:3025-3074`.
- Why: The status view lists subscriptions, advice reads and pending advice but no sensors, so the agent must know to call `get_sensors`/`get_info_value`; the sensor NAV line is only in settlement.
- Exact fix: add `sensors: activeSensors(...)`, per-focus multipliers and `enablingTool: 'buy_sensor'` to infoView, mirroring the subscription block.
- Positive regression scenario: `get_observation` before and after a purchase shows the sensor and its multiplier change.
- Negative regression scenario: no sensors yields an empty list, not an error.

## F5 — Low — NAV keeps counting sensors past their information expiry

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/scoring.ts#sensorCapitalCents` (`:233-240`); `SensorState` has no expiry and `active` is set true once in `src/farmbench/tools/registry/info-records.ts:28-51`.
- Why: `activeSensors` expires the info copy, but the sensing copy's `active` flag is never cleared, so residual capital is counted for the life of the run even after the device stops reporting.
- Exact fix: carry `expiresYearIndex/Day` into `SensorState` and count only non-expired sensors, or prune `state.sensors` on the same clock as `info.sensors`.
- Positive regression scenario: after the catalog lifetime, the sensor no longer contributes to `sensors` NAV and no longer affects advice.
- Negative regression scenario: an active sensor within its lifetime is still counted at its residual.
