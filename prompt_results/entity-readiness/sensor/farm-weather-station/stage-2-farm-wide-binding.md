# Stage 2 — Farm-wide binding

Question: does `createInstalledSensor` install one station with a unique id and a farm-wide focus, without pretending it is field-bound like a probe, and do duplicate installs fail non-destructively?

**Stage verdict: Pass (fully functional).** All applicable gates pass in source. The historical "farm-wide station bought with a field id is silently demoted" caveat is resolved in current source.

## Complete trace

| Trace item | Current-source detail | Class |
|---|---|---|
| Public tool / action, exact schema | `buy_sensor` (`info-economy.ts:272-426`), `get_sensors` (`:427-465`), `recalibrate_sensor` (`machinery-repair.ts:649-733`). | source-verified |
| Handler normalization | `buy_sensor` computes `fieldScope = sensor.coverageAcres === null || fieldId.length === 0 ? null : fieldId` (`info-economy.ts:330-335`). For `farm_weather_station` (`coverageAcres: null`, `info-sensors.ts:77`) this is **always null**, regardless of a caller-supplied field id. The comment at `:330-331` states the intent explicitly. | source-verified |
| `createInstalledSensor` | `info-sensors.ts:147-171`: looks up the catalog definition, checks `sensorAppliesToField` (`:135-144`, farm-wide devices return `true` for any field/null), derives expiry from `lifetimeDays` (3,650), and writes `fieldId: input.fieldId` (null), `coverageAcres: null`, `noiseMultiplier: 0.5`. | source-verified |
| Unique id | `` `SEN-${sensor.id}-${yearIndex}-${day}-${(info.sensors?.length ?? 0) + index + 1}` `` (`info-economy.ts:387`); structurally checked unique by `assertSensors` (`invariants-sensing-marketing-water.ts:90-111`). | source-verified |
| Duplicate guard | `duplicateActiveSensor` (`info-sensors.ts:189-200`) finds an active unit with the same `sensorId` and matching scope (`coverageAcres === null || sensor.fieldId === fieldId`); handler returns `DUPLICATE_SENSOR` with the original state (`info-economy.ts:339-358`). Farm-wide stations all share scope `null`, so a second active station is refused. | source-verified |
| Field-id validation | A supplied field id must exist in `state.fields` or the handler returns `UNKNOWN_FIELD` (`info-economy.ts:316-327`) — but it never becomes the installed scope for a farm-wide device. | source-verified |
| Engine mutation / mirror | `toSensorState` (`info-records.ts:28-55`) omits `fieldId` when null (`...(sensor.fieldId === null ? {} : { fieldId: sensor.fieldId })`), so the `SensorState` mirror is farm-wide too. `coverageAcres: sensor.coverageAcres ?? 0` → 0, accepted by the invariant's `nonNegativeFinite` check. | source-verified |
| Scheduler / Night caller | None at bind time; the station is simply present on both seams for later advice reads. | source-verified |
| Persisted state & invariants | `InstalledSensor` carries `installedAt`, `expiresYearIndex/Day`, `costCents`; mirror carries `installedYearIndex/Day`, `accuracy = 0.5`, `drift = 0`, `active = true`. | source-verified |
| Observation / alert | `get_sensors` shows the installed record with `fieldId: null` and coverage `null`; `get_info_value` still lists `buy_sensor` as the enabling tool. | source-verified |
| Ledger / NAV | Same single purchase posting as stage 1; NAV prices by `sensorId` (`scoring.ts:364-380`), not by scope. | source-verified |

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `buy_sensor`/`get_sensors` provider-visible; no separate "install" verb shadowing the flow. |
| Reachable | Pass | No field id required (`:306`), unknown field refused but non-destructive, duplicate and cap guards explicit. |
| Executed | Pass | Real `createInstalledSensor` + `toSensorState`; caller field never overwrites farm-wide scope. |
| Effective | Pass | Exactly one farm-wide station is installed with null scope on both seams. |
| Observable/recoverable | Pass | Null scope visible in `get_sensors`; refusal codes `DUPLICATE_SENSOR`/`UNKNOWN_FIELD` are specific and keep state unchanged. |
| Settled/durable | Pass | Unique id passes invariant; no field-bound fake; NAV scope-independent. |
| Repeatable/economical | Technical Pass / economic not verified | Rebuy after expiry is allowed (expired units excluded from the duplicate/cap check `:336`, `:359`); no runtime run. |

## Exact source symbols

`src/farmbench/engine/info-sensors.ts#createInstalledSensor`, `#sensorAppliesToField`, `#duplicateActiveSensor`, `#activeSensors`; `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (`buy_sensor` fieldScope/duplicate logic); `src/farmbench/tools/registry/info-records.ts#toSensorState`; `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensors`.
