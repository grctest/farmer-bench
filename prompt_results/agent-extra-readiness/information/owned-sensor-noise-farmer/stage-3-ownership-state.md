# Stage 3 — Ownership state

Does the purchase mark the sensor as owned and persist that state for later ticks?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Written to info network | Yes | `info.sensors: [...info.sensors, ...installed]` `src/farmbench/tools/registry/info-economy.ts:381-384` |
| Written to sensing state | Yes | `sensors: [...state.sensors, ...installed.map(toSensorState)]` `info-economy.ts:386-392` |
| Persisted in farm state | Yes | `FarmState.sensors` `src/farmbench/engine/state/types.ts:472-473` |
| Active flag | Yes | `toSensorState` sets `active: true` `src/farmbench/tools/registry/info-records.ts:28-51` |
| Expiry tracked | Info side yes; sensing side **no** | `InstalledSensor.expiresYearIndex/Day` vs `SensorState` has no expiry |

## Trace

- Tool/schema: `buy_sensor`.
- Handler: dual write (`info-economy.ts:381-392`).
- Persisted state: both arrays.
- Invariants: `assertSensors` `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:84`.
- Evidence class: source-verified.

Verdict: Stage functional for persistence; the sensing copy never expires (F5).
