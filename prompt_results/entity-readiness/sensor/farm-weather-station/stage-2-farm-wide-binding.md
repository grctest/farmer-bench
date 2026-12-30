# Stage 2 — Farm-wide binding

Scope: `createInstalledSensor` installs one station with a unique id and a farm-wide focus, without pretending it is field-bound like a probe; duplicate installs fail non-destructively.

Evidence class: **source-verified** (2026-12-29; seed 1 declared, `realism_v1`, standard opening, 365-day horizon, `full` observability). Runtime not probed.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | PASS | `buy_sensor` and `get_sensors` are provider-visible; `createInstalledSensor` is exported from `info-sensors.ts:147` | source-verified |
| Reachable | PASS | `buy_sensor` accepts a farm-wide `farm_weather_station` with no `fieldId`; the field requirement applies only when `coverageAcres !== null` (`info-economy.ts:306-317`) | source-verified |
| Executed | PASS | Handler sets `fieldScope = null` for farm-wide devices (`info-economy.ts:332-335`), builds a unique id `SEN-<sensorId>-<year>-<day>-<seq>` (`info-economy.ts:387`), and calls `createInstalledSensor` with `fieldId: null` | source-verified |
| Effective | PASS | Stored `InstalledSensor.fieldId === null` and `SensorState.fieldId` is omitted; `sensorNoiseMultiplier` (`info-sensors.ts:203-221`) applies a null-field station to every field, so the station is farm-wide on every band path it feeds | source-verified |
| Observable and recoverable | PARTIAL | `get_sensors`/`get_info_network` expose the null field; however the `buy_sensor` response's top-level `fieldId` echoes the caller's string even though the stored scope is null (`info-economy.ts:416`) — WST-07 | source-verified |
| Settled and durable | PASS | `state.sensors` and `state.extendedSystems.infoNetwork.sensors` persist the record; `advanceSensorDriftNight` and ticks spread the arrays rather than rebuilding them | source-verified |
| Repeatable and economical | PASS | `duplicateActiveSensor` (`info-sensors.ts:189`) matches a farm-wide device for any field; a second install returns `DUPLICATE_SENSOR` before `payCash`/`addOwnerHours`; after catalog expiry `activeSensors` drops it and a new install is accepted | source-verified |

## Trace

- **Engine binding authority** — `createInstalledSensor` (`info-sensors.ts:147-171`) resolves the catalog definition, rejects a missing field only when `coverageAcres !== null` (`sensorAppliesToField`, `info-sensors.ts:131-145`), computes expiry via `addInfoDays`, and returns the `InstalledSensor` record (kind, fieldId, expiry, noise multiplier, coverage, cost).
  - Note: the engine function itself preserves a caller-supplied `fieldId` for a farm-wide device (it only refuses invalid field devices); the tool gate at `info-economy.ts:332` is what forces the scope to null.
- **Tool gate** — `const fieldScope = sensor.coverageAcres === null || fieldId.length === 0 ? null : fieldId` (`info-economy.ts:332`). For the weather station (`coverageAcres: null`) this is always `null`, even when the caller passes a field id. The source comment states the reason: a later replacement must not be refused as a duplicate.
- **Unique id** — `${info.sensors?.length ?? 0} + index + 1` with year/day/kind; the array only grows (expired rows are retained), so successive installs cannot reuse an id. `assertSensors` (`invariants-sensing-marketing-water.ts:86-112`) rejects duplicate sensor ids and out-of-range drift/accuracy.
- **Duplicate guard** — `duplicateActiveSensor(activeInstalled, sensor.id, fieldScope, current)` matches `sensor.sensorId === sensorId && (sensor.coverageAcres === null || sensor.fieldId === fieldId)` (`info-sensors.ts:189-199`). The combined condition `... !== undefined || quantity > 1` returns `DUPLICATE_SENSOR` before money moves (`info-economy.ts:339-354`). `tests/duplicate-installs.test.ts` pins the no-debit and "bought with a field id stays farm-wide" cases.
- **Mirror projection** — `toSensorState` (`tools/registry/info-records.ts:28-58`) maps `weather_station` → `weather_station`, omits `fieldId` when the info record is null, sets `coverageAcres: 0`, `accuracy: 1 - 0.5 = 0.5`, `drift: 0`, and copies the catalog expiry.
- **Observation** — `informationNetworkSnapshot` (`info-economy.ts:144`) publishes `sensors: activeSensors(info.sensors, current)`.

## Stage verdict

**Functional with one low observability drift.** The station is genuinely farm-wide in storage and in every noise calculation; duplicates and multi-unit orders fail atomically; expiry allows a clean re-install. The only defect is that the `buy_sensor` response's top-level `fieldId` echoes the caller field although `installed[].fieldId` is null (WST-07).

