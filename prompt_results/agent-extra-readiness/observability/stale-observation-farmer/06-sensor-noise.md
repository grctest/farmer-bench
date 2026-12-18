# Stage 6 - Sensor noise

**Verdict: WORKS.** `sensorNoiseMultiplier` is not a published-but-uncalled
helper: an installed weather station reaches the imagery reading and moves both
the drawn index values and the published `confidence`. What is missing is
provenance on the readout, not the mechanic.

**Evidence:** source-verified.
**Design reference:** `lat.md/information-programs.md#Sensors and subscriptions`
(information-programs.md:21-27).

## What works

The live chain for an imagery purchase:

1. `buy_sensor` (`src/farmbench/tools/registry/info-economy.ts`, info-economy.ts:275)
   validates the catalog id and installs through
   `src/farmbench/engine/info-sensors.ts#createInstalledSensor`
   (info-sensors.ts:147-171), appending to `extendedSystems.infoNetwork.sensors`
   and the public `state.sensors` seam. It charges cash and owner hours and
   refuses duplicates/unknown fields.
2. `order_imagery` (`src/farmbench/tools/registry/imagery.ts`, registry/imagery.ts:32-51)
   calls `src/farmbench/engine/imagery.ts#orderImagery`.
3. `orderImagery` calls `weatherSensorMultiplier`
   (`src/farmbench/engine/info-sensors.ts#weatherSensorMultiplier`,
   info-sensors.ts:252-257) -> `#sensorNoiseMultiplier`
   (info-sensors.ts:203-220), which walks `activeSensors` (expiry-checked by
   `infoNotExpired`, info-sensors.ts:174-187), filters to the `weather_station`
   kind, multiplies each unique sensor's catalog `noiseMultiplier`, and clamps
   to `[0.15, 1]`.
4. That multiplier scales
   `noiseScale = baseNoise * (1 + cloudRisk) * sensorMultiplier`
   (imagery.ts:175-176), which is the standard deviation of the three
   `normal(seed, 'imagery', ...)` draws (imagery.ts:179-192) and sets
   `confidence = max(0.1, 1 - noiseScale * 2)` (imagery.ts:193-194).

Other live callers of the same helper: `scout_field_visit` uses
`sensorNoiseMultiplier` for scouting (`info-economy.ts:679-706`), strip-trial
design uses it (`info-economy.ts:980-1005`), `get_field_weather` uses the
weather wrapper to tighten forecast bands
(`src/farmbench/tools/registry/observe.ts:540`), and `get_advice` uses
`weatherSensorMultiplier`/`marketSensorMultiplier`
(`src/farmbench/tools/registry/info-advice.ts:547-549`). The helper is also
consumed through `scoutingSensorMultiplier` in
`src/farmbench/tools/registry/field-work.ts:848`.

The catalog is closed at five devices (`SENSOR_CATALOG`, info-sensors.ts:34-95)
with noise 0.5-0.72 and lifetimes 1,460-3,650 days - all longer than the 365-day
horizon, so a purchased sensor cannot expire inside a scored year.

## What is broken or missing

- **No provenance on the reading (Low).** `ImageryOrder` stores values and
  `confidence` but not the effective noise multiplier or the contributing sensor
  ids (`src/farmbench/engine/imagery.ts`, imagery.ts:69-81). An agent comparing
  two orders cannot tell whether confidence differs because of hardware, product
  or cloud risk.
- **The observation's noise label is subscription-only (Low, F14).** The `info`
  slice in `buildObservation` publishes
  `noiseMultiplier: subscriptionNoiseMultiplier(...)`
  (`src/farmbench/engine/observe.ts`, observe.ts:4114-4139) - installed sensors
  are not in that number, even though the surrounding docs describe the slice as
  the combined fidelity readout.
- **`get_sensors` promises a field it does not return (Low, F13).** Its
  description says "plus the current observation-noise multiplier by focus"
  (info-economy.ts:430-435), but the handler returns only `sensors`, `expired`,
  `catalogue`, `catalogAuthority` and `residualBySensorId`
  (info-economy.ts:437-466).
- **`cloudRisk` never varies (Low, F15).** It is a constant multiplier on every
  satellite reading (imagery.ts:175-176); there is no cloud draw and no weather
  dependence, so a "cloudy reading" the docs tell the agent to discount cannot be
  distinguished from a clear one.

## Fix

- Persist `noiseMultiplier` and `contributingSensorIds` on the order (or return
  them from `get_imagery_status`) and label them as advisory.
- Include the sensor multiplier in the observation's info noise label, or rename
  it to `subscriptionNoiseMultiplier`.
- Implement the promised per-focus multiplier in `get_sensors` or drop it from
  the description.
- If cloud cover should matter, derive it from the seeded weather and attenuate
  the reading; otherwise publish it as a fixed product constant.
