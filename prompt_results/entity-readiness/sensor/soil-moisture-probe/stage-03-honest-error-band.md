# Stage 3 - Honest error band

The advice error band is derived from the published accuracy (0.62), never from
the hidden moisture draw - but drift and expiry never enter that band.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Band authority | `moistureNoiseMultiplier` | source-verified `src/farmbench/engine/sensor-irrigation.ts:162-196` |
| Published lookup | `publishedSensorNoiseMultiplier(sensor.sensorId)` | source-verified `sensor-irrigation.ts:187-190`, `src/farmbench/engine/info-sensors.ts:101-103` |
| Fallback | `sensor.accuracy` only when no catalog row exists | source-verified `sensor-irrigation.ts:188-190` |
| Effective multiplier | product of every matching active sensor, floor 0.15 | source-verified `sensor-irrigation.ts:167-192` |
| Error draw | seeded uniform per year/field/day, scaled by the band | source-verified `sensor-irrigation.ts:197-230` |
| Hidden moisture | the true soil water is the centre of the band, never returned | source-verified `sensor-irrigation.ts:204-221` |
| Drift accrual | Night, 0.02/day, capped 1 | source-verified `sensor-irrigation.ts:55-77`, `:96-150` |
| Drift caller | machinery Night system | source-verified `src/farmbench/engine/machinery-system.ts:690`
| Drift read in band | none - published value always wins | source-verified `sensor-irrigation.ts:187-190` |
| Drift notice enabler | `recalibrate_sensor` | source-verified `sensor-irrigation.ts:83-86`, `:130-148` |
| Registered tool | none named `recalibrate_sensor` | source-verified (grep across `src/farmbench/tools`) |
| Recovery engine | `recalibrateSensor` / `sensorRecalibrationAction` with no caller | source-verified `sensor-irrigation.ts:286-340`, `:371-395` |
| Expiry check | none in the band - only `active` and outage | source-verified `sensor-irrigation.ts:169-186` |
| Mirror expiry | absent from `SensorState` | source-verified `src/farmbench/engine/state/sensing-state.ts:17-43` |
| Scouting band | `sensorNoiseMultiplier` uses `activeSensors` (expiry-aware) and dedupes | source-verified `info-sensors.ts:160-205` |

## Trace

`schedule_irrigation` -> `sensorIrrigationAdvice` -> `moistureNoiseMultiplier`
multiplies each active probe's published 0.62 (floor 0.15), then a seeded
uniform draw within `+/- BASE_MOISTURE_ERROR_MM x band` is added to the true
soil water before the deficit is computed. At Night `advanceSensorDriftNight`
stamps `drift` and emits a `SENSOR_DRIFT_DUE` notice naming
`recalibrate_sensor`, but neither the band nor any tool consumes `drift`; no
tool exists to clear it.

## Gates

- Exposed: **pass** - the advice is live.
- Reachable: **pass**.
- Executed: **pass** - the band is consumed.
- Effective: **partial** (SMP-01, SMP-02) - the band is honest at purchase but
  never widens with drift or expiry, and the advertised recovery is unreachable.
- Observable: **partial** - drift is noticed, but nothing reports the current
  band or a recovery action the agent can invoke.
- Durable: **pass** - the sensor record persists.
