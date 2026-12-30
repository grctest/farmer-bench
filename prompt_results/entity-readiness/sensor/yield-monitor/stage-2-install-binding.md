# Stage 2 — Install and binding

## Scope

`createInstalledSensor` binds one monitor to one real field with a unique id; duplicate or unbound installs fail non-destructively.

## Gate result

| Gate | Result | Basis (evidence class) |
|---|---|---|
| Exposed | **PASS** | `buy_sensor` phase `*`, field-scoped catalog row (`coverageAcres: 120 ≠ null`), schema admits `field_id`; `get_sensors` lists active vs expired (`info-economy.ts:442-461`) (`source-verified`). |
| Reachable | **PASS** | A field id must name an existing field (`info-economy.ts:316-327`); `fieldScope` is the supplied field for field devices (`:332-335`); install requires 2 owner-hours (`:379-383`) (`source-verified`). |
| Executed | **PASS** | `createInstalledSensor` validates the field scope, computes expiry (`install + 3,650 days`) and returns an `InstalledSensor`; unique id `SEN-yield_monitor-<year>-<day>-<n>` derived from persisted length (`info-economy.ts:385-392`) (`source-verified`). |
| Effective | **PARTIAL** | The binding is real and `sensorAppliesToField` rejects an unbound field device (`info-sensors.ts:135-145`); `sensorNoiseMultiplier` matches the field (`:211-213`). But `coverageAcres: 120` is never used to bound which fields or acres receive the 0.6 multiplier (YM-07) (`source-verified`). |
| Observable / recoverable | **PASS** | Missing field → `VALIDATION_ERROR` naming `field_id`; unknown field → `UNKNOWN_FIELD`; duplicate same sensor+field → `DUPLICATE_SENSOR`; a duplicate on a different field is allowed; all return `state` unchanged (`source-verified`). |
| Settled / durable | **PASS** | Both `infoNetwork.sensors` and `state.sensors` keep the record; expiry fields are persisted (`expiresYearIndex`, `expiresDay`), and `activeSensors`/`sensorExpired` judge lifetime from them (`info-sensors.ts:174-187`; `sensor-irrigation.ts:175-190`) (`source-verified`). |
| Repeatable / economical | **PASS** | One active unit per (sensor, field); a second field accepts its own monitor; an expired unit may be replaced because expiry is checked before the duplicate guard. No sale path exists for sensors (not required by the prompt) (`source-verified`). |

## End-to-end trace

| Step | Detail | Symbol / location | Evidence |
|---|---|---|---|
| Public tool + schema | `buy_sensor({ sensorId: 'yield_monitor', field_id })` | `info-economy.ts:273-426` | source-verified |
| Availability | Always offered; field-existence check in handler | `registry.ts:1092-1150`; `info-economy.ts:316-327` | source-verified |
| Validation / normalization | `field_id` mirrored to `fieldId`; closed per-domain schema accepts both; handler reads `fieldId`/`field`/`field_id` | `registry-types.ts:276,354-400`; `info-economy.ts:305` | source-verified |
| Handler | `fieldScope`, `duplicateActiveSensor`, `createInstalledSensor` | `info-economy.ts:305-392` | source-verified |
| Engine mutation | `createInstalledSensor` checks `sensorAppliesToField`; expiry via `addInfoDays(installedAt, 3650)`; record `{id, sensorId, kind:'field_sensor', fieldId, installedAt, expires..., noiseMultiplier:0.6, coverageAcres:120, costCents:42000}` | `info-sensors.ts:147-171` | source-verified |
| Scheduler / Night | None (synchronous binding) | — | source-verified |
| Persisted state | `InstalledSensor` list plus `SensorState` mirror; `assertSensors` validates kinds/ids/dates (`invariants-sensing-marketing-water.ts:86-116`) | `info-economy.ts:399-410`; `info-records.ts:28-56` | source-verified |
| Observation / alert | `get_sensors` active/expired split; `get_info_network`; observation `sensorCoverage.sensors` includes `fieldId`, `coverageAcres`, `noiseMultiplier` | `info-economy.ts:442-447`; `observe.ts:5690-5699` | source-verified |
| Ledger / NAV | No separate ledger entry; NAV residual via `sensorCapitalCents` (see Stage 5) | `scoring.ts:389-406` | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Field device with no field id fails non-destructively | source-verified | `info-economy.ts:306-315`; `info-sensors.ts:135-145` |
| Unknown field fails with `UNKNOWN_FIELD` | source-verified | `info-economy.ts:316-327` |
| Duplicate same sensor+field rejected; different field allowed | source-verified | `info-sensors.ts:189-200`; `info-economy.ts:339-358` |
| Unique install id derived from year/day/index | source-verified | `info-economy.ts:385-392` |
| Expiry persisted as install + 3,650 days | source-verified | `info-sensors.ts:157-168`; `addInfoDays` `info-state.ts:325-334` |
| `coverageAcres` is never consulted for gating | source-verified | all `coverageAcres` consumers at `info-sensors.ts:140,168,198` and display sites |
| Two monitors on different fields both apply | source-verified | `sensorNoiseMultiplier` per-field filter `info-sensors.ts:211-213` |

## Findings in this stage

- **YM-07 (Medium):** `coverageAcres: 120` is dead metadata; scope is by field id only.
- **YM-06 (Low):** records are never pruned; invariant ceiling is 400.

## Stage verdict

**Fully functional (source-verified)** for binding and duplicate safety; **Partially functional** for advertised acres scope.
