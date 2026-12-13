# Stage 3 - Honest error band

`weatherSensorMultiplier` tightens the published weather/forecast band from the station's
0.5 accuracy, never from the hidden weather draw - but the band ignores drift.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Band authority | `weatherSensorMultiplier` -> `sensorNoiseMultiplier(['weather_station'], null)` | source-verified `src/farmbench/engine/info-sensors.ts:234-239`, `:185-201` |
| Published accuracy | 0.5 from the catalog row | source-verified `info-sensors.ts:79`, `:199` |
| Band source | the installed record's `noiseMultiplier` (copied at install) | source-verified `info-sensors.ts:129-157` (`noiseMultiplier: sensor.noiseMultiplier`) |
| Expiry | active sensors only | source-verified `info-sensors.ts:160-170`, `:193` |
| Dedupe | by sensor id + field | source-verified `info-sensors.ts:196-198` |
| Floor | 0.15 | source-verified `info-sensors.ts:201` |
| Hidden draw | weather is not read by the band | source-verified `info-sensors.ts:234-239` |
| Drift source | `state.sensors[].drift`, accrued at Night | source-verified `src/farmbench/engine/sensor-irrigation.ts:96-150`, `src/farmbench/engine/machinery-system.ts:690` |
| Drift read by band | none - the band never reads `state.sensors` | source-verified `info-sensors.ts:185-201` |
| Recalibration | `recalibrateSensor` engine, no caller; `recalibrate_sensor` not registered | source-verified `sensor-irrigation.ts:286-340`, `:371-395`, `:86` |
| Residual | `sensorResidualCents('weather_station')` = 65,000c | source-verified `info-sensors.ts:254-270` |

## Trace

Forecast, imagery and advice reads call `weatherSensorMultiplier(info.sensors,
current)`; each active, in-scope station multiplies the 0.5 into the read's
noise scale. The `drift` accrued on the `state.sensors` mirror is never mapped
back into `info.sensors[].noiseMultiplier`, so the band stays exactly 0.5
forever, and no tool can recalibrate or repair the station.

## Gates

- Exposed: **pass** - the band is live.
- Reachable: **pass**.
- Executed: **pass** - consumed by three reads.
- Effective: **partial** (WST-02) - drift and the advertised recovery never reach the band.
- Observable: **partial** - the drift notice is emitted, but no read reports the
  current band or an invokable recovery.
- Durable: **pass** - expiry is honoured in this path.
