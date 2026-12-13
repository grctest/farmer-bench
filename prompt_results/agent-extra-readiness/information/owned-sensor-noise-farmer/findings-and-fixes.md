# Findings and fixes

Ranked Critical / High / Medium / Low. Each finding is source-verified with a
live-caller chain; no runtime probe was run in this pass (batch rules), so
runtime behavior is **not re-probed**.

No Critical findings.

## SN-01 - High - The drift notice advertises `recalibrate_sensor`, but no such tool exists and the recalibration seam has no caller

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/sensor-irrigation.ts`:
  `SENSOR_RECALIBRATION_ENABLING_TOOL = 'recalibrate_sensor'` (86) is put on the
  notice by `advanceSensorDriftNight` (136-147), which is live at
  `src/farmbench/engine/machinery-system.ts:690`. `recalibrateSensor` (286-351)
  and `sensorRecalibrationAction` (371-391) have no caller outside their own
  module (grep over `src/farmbench`). No tool named `recalibrate_sensor` is
  registered in `src/farmbench/tools/registry/` (the nearest repair tools are
  `repair_machine`, `repair_structure`, `repair_infrastructure_asset`,
  `repair_burst_pipe`, `repair_tile`).
- **Why:** Night keeps accruing drift and emitting a notice that names an
  un-callable tool. The agent is told to use a tool the surface does not have,
  so the only priced recovery is unreachable and the notice is a dead end.
- **Exact fix:** register a `recalibrate_sensor` tool in the info-economy (or
  machinery-repair) registry that resolves `sensorRecalibrationAction(state, sensorId)`
  and applies `recalibrate`, with an explicit input schema (`sensorId`,
  `sensor_id`) - or, if recalibration is meant to be free service, change the
  constant and the notice to the tool that really handles it. Add the tool to
  the registry inventory.
- **Positive regression scenario:** after drift, the notice's enabling tool is
  callable, debits `SENSOR_RECALIBRATION_COST_CENTS`, lowers drift and restores
  accuracy.
- **Negative regression scenario:** an unknown sensor id returns `UNKNOWN_SENSOR`;
  no second charge for the same visit; drift stays within 0..1.

## SN-02 - High - Sensor drift and recalibration never change irrigation advice

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier`
  (162-193) uses `publishedSensorNoiseMultiplier(sensor.sensorId)` when the id is
  catalogued (187-189) and never reads `sensor.drift`; `recalibrateSensor`
  writes `drift`/`accuracy` (327-332) and `advanceSensorDriftNight` writes
  `drift` (124-129). The consumer is
  `sensorIrrigationAdvice` (197-226), live through `schedule_irrigation`
  (`src/farmbench/tools/registry/crop-animal-expansion.ts:311`).
- **Why:** for every catalog sensor the advice multiplier is the constant
  catalog value, so drift accrual and paid recalibration are advisory-only with
  respect to advice error. The documented curve
  (`lat.md/land-water.md#Farm utilities`: drift widens error until recalibration
  writes it back) does not hold.
- **Exact fix:** in `moistureNoiseMultiplier`, combine the catalog multiplier
  with the sensor's service state, e.g.
  `noise = published * (1 + drift) * accuracyFactor` clamped to [0.15, 1], so
  drift widens and recalibration narrows the error; keep the published
  multiplier as the floor of the best case.
- **Positive regression scenario:** a drifted probe produces a wider error range
  than a fresh one; after recalibration it narrows again.
- **Negative regression scenario:** a fresh probe still yields exactly the
  catalog multiplier and the existing advice shape.

## SN-03 - High - Expired sensors keep tightening irrigation advice forever

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier`
  (168-192) checks only `sensor.active === true` and an outage window;
  `toSensorState` sets `active: true` with no expiry
  (`src/farmbench/tools/registry/info-records.ts:28-51`), and the mirror's
  `active` is never cleared (`src/farmbench/engine/scoring.ts:400-404`). By
  contrast `sensorNoiseMultiplier` filters with expiry-aware `activeSensors`
  (`src/farmbench/engine/info-sensors.ts:193`), and NAV drops expired sensors
  (`scoring.ts:395-407`).
- **Why:** after `lifetimeDays` (1,460 for a soil probe) the hardware is dead
  for NAV, info reads and duplicate protection, but still improves irrigation
  advice indefinitely - a free, permanent benefit.
- **Exact fix:** give `SensorState` expiry fields (or look the lifetime up in
  `SENSOR_CATALOG` from `installedYearIndex/Day`) and skip expired sensors in
  `moistureNoiseMultiplier`, matching `activeSensors`.
- **Positive regression scenario:** at install + lifetime + 1 day, the moisture
  multiplier returns 1 and the advice equals the no-sensor advice.
- **Negative regression scenario:** on the last valid day the sensor still
  applies; `buy_sensor` can re-install after expiry.

## SN-04 - Medium - The exact "hidden" moisture is published, contradicting the design doc, and the noise draw is seed-recomputable

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/observe.ts:394` (`get_fields` returns
  `waterMm: soil.waterMm`), `src/farmbench/engine/observe-views.ts:2743`
  (`soilWaterMm`), `src/farmbench/engine/observe-views.ts:3088` (`waterContent`).
  The doc claim is in `lat.md/land-water.md#Farm utilities` ("the exact hidden
  moisture is never published"). The noise draw
  (`sensor-irrigation.ts:204-211`) uses the run seed, published via
  `src/farmbench/engine/run-config.ts:401-405` and `get_run_config`
  (`src/farmbench/tools/registry/foundation.ts:1210-1211`).
- **Why:** the agent can read the exact moisture the advice is supposed to
  conceal, and can recompute the error from the published seed. The sensor
  purchase is therefore not about information the agent lacks.
- **Exact fix:** either stop publishing raw `waterMm`/`waterContent` (publish a
  bounded band or a sensor-scaled reading), or update the doc to say moisture is
  observable and the sensor only improves the advice estimate; salt the sensor
  draw if concealment is intended.
- **Positive regression scenario:** the observation exposes a band whose width
  shrinks with sensor ownership, never the exact value.
- **Negative regression scenario:** settlement still reads persisted soil water,
  not the advice.

## SN-05 - Low - `accuracy` is stored as 1 - noise but consumed as noise for unknown sensor ids

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/info-records.ts#toSensorState`
  (47) sets `accuracy: clampUnit(1 - sensor.noiseMultiplier)`;
  `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` (187-190)
  uses `noise = published ?? accuracy`, i.e. it treats a higher accuracy as more
  noise.
- **Why:** for a sensor id missing from the catalog the multiplier is inverted
  (a perfect sensor would add maximum noise). Catalog sensors are unaffected
  today, but legacy or custom ids are wrong.
- **Exact fix:** use `noise = published ?? (1 - accuracy)` and rename the field
  or document its polarity.
- **Positive regression scenario:** an unknown id with `accuracy: 1` yields
  multiplier 1 (or the 0.15 floor only when justified), not maximum error.
- **Negative regression scenario:** catalog sensors keep their published
  multipliers.

## Notes (not findings)

- `sensorCapitalCents` values active hardware at full catalog cost until a
  cliff at expiry; conservative and documented, and terminal recovery includes
  it (scoring.ts:1753-1760).
- `forecastWeatherWithConfidence` takes no sensor input; `get_weather_forecast`
  applies the multiplier (observe.ts:556-586). Works end-to-end through the tool.
- The A/B evidence run was not performed: **not re-probed**.
