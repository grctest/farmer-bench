# Stage 5 - Advice fidelity

Verdict: **partial**. The irrigation advice does respond to the sensor's
catalog multiplier, but it ignores drift, recalibration and expiry, and the
"hidden" moisture it reads is published elsewhere.

## What the stage promises

`sensorIrrigationAdvice` should change its recommendation when the multiplier
tightens, and the exact hidden moisture should not be revealed.

## What the code does

- `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` (197-226):
  - `noise = moistureNoiseMultiplier(sensors, field.id, current)` (203);
  - `draw = uniform(seed, 'sensors', current.day, rngPhaseCoordinate(...), 0)`
    (204-210);
  - `errorMm = (draw*2-1) * BASE_MOISTURE_ERROR_MM * noise` (211);
  - `observedMoistureMm = max(0, field.soil.waterMm + errorMm)` (212);
  - the advised depth is the capped deficit to 75% of field capacity
    (213-218).
- `moistureNoiseMultiplier` (162-193) iterates `state.sensors`, skips inactive
  and outage-window sensors, and multiplies
  `publishedSensorNoiseMultiplier(sensor.sensorId)` when the id is known, else
  `sensor.accuracy` (187-190).
- Live caller: `src/farmbench/tools/registry/crop-animal-expansion.ts:311`
  inside `schedule_irrigation` (order 146.5), which then books a real work
  order (313-340).

## What works

- A soil probe drops the multiplier from 1 to 0.62 (`SENSOR_CATALOG`,
  info-sensors.ts:47-58), so the error range and the recommendation change.
- The multiplier is echoed in the advice (`noiseMultiplier`, `confidencePct`,
  223-224).

## What is missing

- **Drift and recalibration never reach advice.** `moistureNoiseMultiplier`
  prefers the catalog multiplier over `sensor.accuracy` and never reads
  `sensor.drift`; `advanceSensorDriftNight` (96-150, live at
  `src/farmbench/engine/machinery-system.ts:690`) and `recalibrateSensor`
  (286-351) write those fields. So SN-02.
- **Expired sensors keep counting.** The sensing mirror never clears `active`
  and `moistureNoiseMultiplier` has no lifetime check, unlike
  `sensorNoiseMultiplier` (info-sensors.ts:193).
- **The hidden moisture is published.** `get_fields` returns
  `waterMm: soil.waterMm` (`src/farmbench/tools/registry/observe.ts:394`) and
  the observation projection exposes `soilWaterMm`
  (`src/farmbench/engine/observe-views.ts:2743`), contradicting
  `lat.md/land-water.md#Farm utilities` ("the exact hidden moisture is never
  published"). With the published run seed the draw is also recomputable.
  SN-04.
- The accuracy/noise inversion for unknown sensor ids (SN-05).

Runtime: **not re-probed**.
