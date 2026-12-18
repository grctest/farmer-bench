# Stage 2 — Install and binding

**Verdict: Fully functional.** One monitor binds to one real field with a unique id; unbound field devices and duplicates/refused multi-unit orders fail non-destructively.

## Complete trace

| Aspect | Current reality (source-verified) |
|---|---|
| Public tool / action / schema | Same `buy_sensor` entry (`info-economy.ts:275-425`); field aliases `fieldId \| field \| field_id`, `quantity` 1–10. |
| Registration / availability predicate | Identical to Stage 1 (single registry entry, `observe`/`*`, admitted, no preview shadow). |
| Handler | Field presence required when `sensor.coverageAcres !== null` (`:306-315` → `VALIDATION_ERROR`), and the field id must exist in `state.fields` (`:316-327` → `UNKNOWN_FIELD`). `fieldScope` is null for farm-wide devices or an explicit field id (`:332-335`). |
| Engine mutation | `createInstalledSensor` (`info-sensors.ts#createInstalledSensor` :147-171) resolves the catalog definition, calls `sensorAppliesToField` (:135-144), computes expiry via `addInfoDays(installedAt, lifetimeDays)`, and copies `sensorId`, `kind`, `fieldId`, `noiseMultiplier`, `coverageAcres`, `costCents` from the catalog. Array built :385-392; appended :399-402 and mirrored :404-410. |
| Scheduler / Night caller | None; binding is synchronous. No work order is created for a sensor install. |
| Persisted state / invariants | `InstalledSensor` record (`info-state.ts:24-39`) with a unique id (`SEN-...-<n>` :387, `n` derived from existing sensor count so concurrent purchases same day do not collide). Expiry is absolute-day via `info-state.ts#addInfoDays`. |
| Observation / alert | `get_sensors` :443-460 publishes active vs expired and per-sensor residual; duplicate refusal returns `DUPLICATE_SENSOR` with `sensorId`, `fieldId`, `quantity`, reason. |
| Ledger / NAV settlement | No settlement at bind time beyond the single purchase debit (Stage 1/5). |
| Exact source symbols | `info-sensors.ts#sensorAppliesToField` :135-144, `#createInstalledSensor` :147-171, `#activeSensors` :174-187, `#duplicateActiveSensor` :189-200; `info-economy.ts#buy_sensor` :305-402; `info-records.ts#toSensorState` :28-39. |
| Evidence class | source-verified. |

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Binding args admitted by the single `buy_sensor` schema. |
| Reachable | Pass | Agent can supply a real field id from `state.fields`; no hidden field state is required. |
| Executed | Pass | `sensorAppliesToField` + explicit field lookup + `duplicateActiveSensor` guard route before mutation. |
| Effective | Pass | One field-scoped `InstalledSensor` persisted in both state mirrors. |
| Observable/recoverable | Pass | `VALIDATION_ERROR`, `UNKNOWN_FIELD`, `DUPLICATE_SENSOR` codes are specific and non-destructive; refusal returns unchanged state. |
| Settled/durable | Pass | Expiry stamped from catalogue lifetime; record persists past rollover with no field-state coupling. |
| Repeatable/economical | Pass (static) | Replacement is possible once the old unit expires (expired units excluded from the duplicate/cap checks via `activeSensors`). Runtime not re-probed. |

## Duplicate / cap detail (source-verified)

- `duplicateActiveSensor(sensors, sensorId, fieldScope, current)` (`info-sensors.ts:189-200`) matches active units with the same `sensorId` and either farm-wide (`coverageAcres === null`) or the same field.
- The explicit `quantity > 1` clause (`info-economy.ts:339-358`) refuses multi-unit orders with `DUPLICATE_SENSOR` rather than installing a second unit — this closes the prior YM-03 bypass.
- `MAX_SENSORS = 40` (`info-economy.ts:110`); the cap counts only `activeInstalled.length + quantity` (`:359-366`), so expired records do not consume lifetime capacity — this closes the prior YM-04 cap concern.
