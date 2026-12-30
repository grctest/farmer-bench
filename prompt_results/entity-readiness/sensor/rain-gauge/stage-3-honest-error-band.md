# Stage 3 — Honest error band

## Scope

`sensorNoiseMultiplier` derives the field-sensor band from the published
accuracy, and `sensorKindsForFocus` confirms which scouting focuses the gauge
covers (pest, weed, stand) versus what it cannot affect (weather or market
truth).

## Trace

### Exposed

The published accuracy is `noiseMultiplier: 0.72` on the `rain_gauge` row
(`engine/info-sensors.ts#SENSOR_CATALOG`) and is re-published by
`get_sensors.catalogue`, by the observation catalogue and by `get_sensors`
echo on the installed record. No hidden constant overrides it (RG-01 resolved).

### Executed — the band

`src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier(sensors, kinds,
fieldId, current)`:

- iterates `activeSensors(...)` (expiry-aware);
- keeps only sensors whose `kind` is in the requested `kinds` and whose
  `fieldId` is either `null` (farm-wide) or equal to the requested field;
- de-duplicates by `sensorId:fieldId`, so a duplicated record cannot multiply
  the same device twice;
- multiplies the catalog `noiseMultiplier` values and clamps the product to
  `[0.15, 1]`.

For a single rain gauge on a field this yields `0.72`.

`src/farmbench/engine/info-sensors.ts#sensorKindsForFocus`:

| Focus | Kinds | Rain gauge covers? |
|---|---|---|
| `pest` | `['field_sensor']` | yes |
| `weed` | `['field_sensor']` | yes |
| `stand` | `['field_sensor']` | yes |
| `nutrient` | `['soil_probe']` | no |
| `moisture` | `['weather_station', 'soil_probe', 'field_sensor']` | **yes** (see RG-04) |
| anything else | `[]` | no |

`src/farmbench/engine/info-sensors.ts#scoutingSensorMultiplier` is the only
caller of `sensorKindsForFocus`. Its only live caller is the pest scouting path
in `src/farmbench/tools/registry/field-work.ts` (`scoutingSensorMultiplier(...,
'pest', ...)`). The `moisture` branch of `sensorKindsForFocus` therefore has no
live caller.

Weather and market truth are explicitly out of scope for the gauge:
`weatherSensorMultiplier` requests only `['weather_station']` and
`marketSensorMultiplier` only `['market_terminal']`; `sensorNoiseMultiplier`
skips a field-bound device when `fieldId` is `null`. A rain gauge cannot change
weather advice or price advice.

### The three moisture authorities (RG-04)

| Authority | Rain gauge counts? |
|---|---|
| `info-sensors.ts#sensorKindsForFocus('moisture')` → `['weather_station','soil_probe','field_sensor']` | yes |
| `info-economy.ts` `scout_field_visit` inline focus map (`moisture` → `['weather_station','soil_probe']`) | no |
| `sensor-irrigation.ts#moistureNoiseMultiplier` (via `sensorLive`, kinds `soil_probe|soil_moisture|weather_station`) | yes — only because `toSensorState` mirrored the gauge as `soil_moisture` |

The same purchase therefore tightens a `schedule_irrigation` reading and the
field-observation `irrigationAdvice`, but does not tighten a paid `moisture`
scouting visit. This is invisible to the agent: the `schedule_irrigation`
description says "An installed soil probe narrows the error", and the
`scout_field_visit` description only says "Sensors and subscriptions reduce
noise". Neither states which hardware covers which focus.

### Effective

The band flows into:

- scouting record precision (`engine/scouting.ts#createScoutingRecord`,
  `precision = max(0.05, 1 - 0.55 * multiplier)`);
- irrigation advice error
  (`sensor-irrigation.ts#sensorIrrigationAdvice`,
  `errorMm = (draw*2-1) * BASE_MOISTURE_ERROR_MM * noise`), which drives
  `advisedMm` and `confidencePct`;
- strip-trial plot noise (`info-economy.ts` create_strip_trial path passes
  `sensorNoiseMultiplier(info.sensors, ['field_sensor'], field.id, current)`).

### Observable and recoverable

- Each scouting record returns the `noiseMultiplier` actually applied and a
  `precision`, and `scout_field_visit` returns `sensorMultiplier` and
  `subscriptionMultiplier`.
- `schedule_irrigation` and the field observation return
  `noiseMultiplier` and `confidencePct` plus `sensorDerived` / `sensorCount`.
- `get_sensors` description claims a per-focus multiplier readout (RG-05): the
  handler does not return one, so a pre-purchase comparison is not observable.

### Settled and durable

The band is recomputed from persisted installs on every read; it is not stored
as a settlement input.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Band is derived from the published 0.72 over active, field-matching, de-duplicated devices | source-verified | `engine/info-sensors.ts#sensorNoiseMultiplier` |
| Gauge covers pest, weed and stand | source-verified | `#sensorKindsForFocus` |
| Gauge does not affect weather or market multipliers | source-verified | `#weatherSensorMultiplier`, `#marketSensorMultiplier` |
| Moisture scoping has three conflicting authorities | source-verified | `#sensorKindsForFocus`, `info-economy.ts` order 81, `sensor-irrigation.ts#moistureNoiseMultiplier` (`sensorLive`) |
| `sensorKindsForFocus` moisture branch has no live caller | source-verified | grep of `scoutingSensorMultiplier` callers |
| RG-01 (previously a separate 0.92 constant in irrigation advice) is resolved | source-verified | `sensor-irrigation.ts` uses `publishedSensorNoiseMultiplier` |

## Status

**Partially functional** (source-verified). The published band itself is honest
and live; moisture scope is contradictory and the gauge's mirrored kind is a
re-labelling rather than a real moisture probe. Not runtime-probed.
