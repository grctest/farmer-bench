# Stage 4 - Noise tightening

Verdict: **works** for the info read paths: `sensorNoiseMultiplier` drops once a
matching sensor is owned and unexpired.

## What the stage promises

`sensorNoiseMultiplier` should actually drop once the sensor is owned.

## What the code does

- `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` (185-202) starts
  at 1, multiplies each active matching sensor's published multiplier, dedupes
  by `(sensorId, fieldId)`, and clamps to the 0.15 floor.
- Live caller chain:
  - `scoutingSensorMultiplier` (219-231) -> scouting reads;
  - `weatherSensorMultiplier` (234-239) -> `get_weather_forecast`
    (`src/farmbench/tools/registry/observe.ts:534-540`) and weather advice
    (`src/farmbench/tools/registry/info-advice.ts:544-549`);
  - `marketSensorMultiplier` (242-247) -> price advice (info-advice.ts:546-549)
    and published as `marketSensorMultiplier` (773);
  - `get_sensors` and the scouting read in
    `src/farmbench/tools/registry/info-economy.ts:646,949`.
- Stacking is multiplicative and floored at 0.15 (line 201), so hardware
  cannot drive error to zero.

## What works

- Ownership changes the multiplier on live reads, and the catalog is the single
  authority for each device's factor.
- Field devices apply only to their assigned field
  (`sensor.fieldId !== null && sensor.fieldId !== fieldId`, line 195).

## What is missing

- The irrigation advice does not use `sensorNoiseMultiplier`; it uses its own
  `moistureNoiseMultiplier` over the sensing mirror (stage 5), which has no
  expiry check.

Runtime: **not re-probed**.
