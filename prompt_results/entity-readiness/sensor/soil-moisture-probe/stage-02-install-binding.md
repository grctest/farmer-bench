# Stage 2 — Install and field binding (`soil_moisture_probe`)

Verdict: **partially functional** (SM-01). Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Field requirement | `sensorAppliesToField` rejects a field-device install with no field | `engine/info-sensors.ts:111–116`; handler `tools/registry/info-economy.ts:290–299` |
| Real field | handler returns `UNKNOWN_FIELD` if the named field is absent | `info-economy.ts:300–311` |
| Unique id | id `SEN-soil_moisture_probe-<year>-<day>-<n>` derived from install count | `info-economy.ts:337–344` |
| Expiry | derived from catalog `lifetimeDays` via `addInfoDays` | `info-sensors.ts:129–140` |
| Duplicate guard | **absent** — no check for an existing active probe on the same field | `info-economy.ts:312–354` (SM-01) |
| Non-destructive failure | all guards precede `payCash` and record append | `info-economy.ts:281–335` |

## Complete trace

- **Tool/schema**: `buy_sensor` with `fieldId`; field is required for this kind.
- **Reachability**: field must exist; cash, owner hours and `MAX_SENSORS` must allow the purchase.
- **Execution**: appends one `InstalledSensor` to info state and one mirrored `SensorState` to `state.sensors`.
- **Scheduler/Night**: none; `activeSensors` filters by expiry on reads.
- **Persisted state/invariants**: ids unique by counter; dual seams kept in sync by `toSensorState`.
- **Observation**: `get_sensors` lists active and expired installs.
- **Ledger/NAV**: one `payCash` per purchase; residual counted once per active sensor.
- **Exact fix**: in `tools/registry/info-economy.ts#buy_sensor`, reject with `ALREADY_INSTALLED` when an active `soil_probe` already covers `fieldId`, or cap one probe per field per season; keep quantity>1 only for farm-wide devices.
- **Positive regression**: a second probe purchase on the same field returns `ALREADY_INSTALLED` with unchanged cash and sensors.
- **Negative regression**: buying for a different field or after expiry succeeds with a unique id.
