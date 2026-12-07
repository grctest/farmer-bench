# Stage 3 — Honest error band

The band is honest: every weather multiplier is the published catalog value and is applied to
forecast/imagery noise, never derived from the hidden weather draw. The maintenance half is not:
`sensorNoiseMultiplier` reads the install-time `noiseMultiplier` and `moistureNoiseMultiplier` reads
the published value, so neither reads `drift` or `accuracy`.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Weather multiplier | `weatherSensorMultiplier` `info-sensors.ts:234-239` | source-verified |
| Multiplier source | `sensorNoiseMultiplier` `info-sensors.ts:185-202` (uses `sensor.noiseMultiplier`, `199`) | source-verified |
| Irrigation-advice multiplier | `moistureNoiseMultiplier` `sensor-irrigation.ts:162-193` (`published ?? accuracy`, `187-189`) | source-verified |
| Drift generation/caller | `accrueSensorDrift` `71-80`; `advanceSensorDriftNight` `96-150`; `machinery-system.ts:685` | source-verified |
| Recalibration curve | `sensorRecalibrationEffect` `241-254`; `recalibrateSensor` `286-351` | source-verified |
| Advertised recovery tool | `SENSOR_RECALIBRATION_ENABLING_TOOL = 'recalibrate_sensor'` `86`; no registry entry | source-verified |
| Observation-side handle | `sensorRecalibrationAction` `371-391`; no caller | source-verified |

## Trace

- Public action: `get_weather` / weather advice (`observe.ts:536`), `get_advice` weather topic
  (`info-advice.ts:543-548`), imagery order (`imagery.ts:171-176`), `schedule_irrigation`.
- Handler: registry entries read the multiplier.
- Engine mutation: none in reads.
- Scheduler/Night: drift writes `drift`/`lastDrift*` and a `SENSOR_DRIFT_DUE` notice naming the
  unregistered tool.
- Persisted/invariants: `drift`, `accuracy` unit-interval checked.
- Observation/alert: drift notice dead-ends.
- Ledger/NAV: recalibration would post 3,500¢ but is unreachable.
- Evidence: source-verified.

## Verdict

**Partially functional.** Honest published band: pass. Drift/recalibration effectiveness and
recoverability: fail. Findings WST-11 (High) and WST-12 (High).
