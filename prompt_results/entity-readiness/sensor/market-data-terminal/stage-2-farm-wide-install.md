# Stage 2 — Farm-wide install

**Stage verdict: Fully functional.** `createInstalledSensor` installs exactly one terminal with a unique id and no field binding; a caller-supplied field id cannot bind a farm-wide device, and a duplicate is refused non-destructively.

## Evidence matrix

| Gate | Result | Exact source symbol / lines | Class |
|---|---|---|---|
| Exposed | Pass | `buy_sensor` registered once at `info-economy.ts:275`; no placeholder/shadow entry (`registry.ts#TOOL_BY_NAME:908-917`) | source-verified |
| Reachable — field-scope prerequisite | Pass (farm-wide) | `sensor.coverageAcres === null` for `market_terminal` (`info-sensors.ts:89`); `sensorAppliesToField` returns `true` regardless of field id (`info-sensors.ts:135-144`); `buy_sensor` field validation at `info-economy.ts:305-327` only requires a field for field-scoped devices (`:306`) | source-verified |
| Executed — normalized scope and unique id | Pass | `fieldScope = sensor.coverageAcres === null || fieldId.length === 0 ? null : fieldId` (`info-economy.ts:332-335`); unique id at `:387`; `createInstalledSensor` at `:385-392` | source-verified |
| Effective — no field binding persisted | Pass | `createInstalledSensor` writes `fieldId: input.fieldId` (`info-sensors.ts:163`) = `null`; `toSensorState` omits `fieldId` when null (`info-records.ts:47`) | source-verified |
| Observable and recoverable — duplicate guard is specific, non-destructive | Pass | `duplicateActiveSensor` (`info-sensors.ts:189-200`) + guard (`info-economy.ts:339-358`) return `DUPLICATE_SENSOR` with `sensorId`, `fieldId`, `quantity`, `reason` and the **original** `state` | source-verified |
| Settled and durable — lifetime and cap | Pass | expiry `addInfoDays(installedAt, 1825)` (`info-sensors.ts:158`, `info-economy.ts:384`); cap counts active only (`info-economy.ts:336,360`) | source-verified |
| Repeatable / guard safety | Pass | expired hardware excluded from cap (`:359-360`); duplicate refusal consumes no cash/hours (`:348-357` before `payCash` at `:393`) | source-verified |

## Complete operational trace

- **Public tool / action and exact schema:** `buy_sensor` with `sensorId`/`sensor`/`sensor_id`, optional `fieldId`/`field`/`field_id`, `quantity` (generated closed schema; see stage 1). A farm-wide install needs no field argument.
- **Registration and availability predicate:** `infoEconomyToolEntries:271-426` at order 79, domain `observe`, phase `'*'`; no `available`/`prerequisite`.
- **Handler:** `info-economy.ts:281-424`. Lines 332-335 force `fieldScope = null` for a farm-wide device even when the caller passes a field id — the post-remediation fix for the former MT-01 silent-dead-terminal caveat. Lines 339-347 refuse a second active unit of the same sensor/scope and refuse any `quantity > 1` (the former MT-03 bypass) before money moves.
- **Engine mutation:** `createInstalledSensor` (`info-sensors.ts:147-171`) validates with `sensorDefinition` and `sensorAppliesToField`, derives expiry from the catalog lifetime and stores `noiseMultiplier=0.7`, `coverageAcres=null`, `fieldId=null`; mirrored to `state.sensors` via `toSensorState` (`info-records.ts:28-55`).
- **Scheduler / Night caller:** none at install; a later Night sweep (`advanceSensorDriftNight`) scopes drift to moisture sensors only and does not touch this kind (`sensor-irrigation.ts#RECALIBRABLE_SENSOR_KINDS:271-275`).
- **Persisted state and invariants:** `info.sensors` (rich record) and `state.sensors` (public seam); id `SEN-market_terminal-<year>-<day>-<n>`; `MAX_SENSORS=40` over active units; uniqueness asserted at registry level for tools and by `duplicateActiveSensor` for installs.
- **Observation or alert:** `get_sensors` lists active/expired units and `residualBySensorId` (`info-economy.ts:436-463`); `get_info_network` publishes `sensors` and `installedSensorCount` (`info-economy.ts:151-152`).
- **Ledger and NAV settlement:** purchase posts once (stage 1/5); install itself posts nothing beyond the purchase.
- **Exact source symbols:** `src/farmbench/engine/info-sensors.ts#createInstalledSensor:147`, `#sensorAppliesToField:135`, `#activeSensors:174`, `#duplicateActiveSensor:189`; `src/farmbench/tools/registry/info-economy.ts:buy_sensor:281-424` (scope `:332-335`, guards `:339-366`, create `:385-392`); `src/farmbench/tools/registry/info-records.ts#toSensorState:28-55`.
- **Evidence class:** source-verified; no runtime probe.

## Notes

- **Low echo drift (F-MT-05):** `buy_sensor` forces the stored scope to `null` but echoes the caller's raw field id in `data.fieldId` at `info-economy.ts:416` (`fieldId.length === 0 ? null : fieldId`). The `data.installed` records still show the truthful `fieldId: null`. Non-blocking; see findings.
- The former MT-01/MT-02/MT-03 caveats are **resolved in current source** (scope forcing, active-only cap, explicit `quantity > 1` refusal); see the "Resolved since prior audit" subsection of `findings-and-fixes.md`.
