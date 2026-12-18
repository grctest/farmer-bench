# Stage 2: Install and binding

Verdict: **Fully functional with one Low note (Pass; F-04)**. All evidence **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Evidence | Exact symbol / line | Class |
|---|---|---|---|
| Executed | `createInstalledSensor` records `fieldId`, `installedAt`, mirrored `expiresYearIndex`/`expiresDay`, catalog `noiseMultiplier`, `costCents`, `coverageAcres`, and a unique `id`. | `src/farmbench/engine/info-sensors.ts#createInstalledSensor` :147–171 | source-verified |
| One probe → one real field | `sensorAppliesToField` requires coverage-acres devices to have a field id and (when `farm` supplied) that id to exist among `farm.fields`. The probe has `coverageAcres: 60`, so it is field-scoped. | `info-sensors.ts#sensorAppliesToField` :135–144; `SENSOR_CATALOG` :48–58 | source-verified |
| Binding stored in both seams | `buy_sensor` writes the InstalledSensor into `info.sensors[]` and the projected `SensorState` (with `fieldId`, `active: true`, `drift: 0`, `accuracy = 1 − noiseMultiplier`) into `state.sensors[]`. | `info-economy.ts#buy_sensor` :399–410; `info-records.ts#toSensorState` :28–54 | source-verified |
| Unbound install refused non-destructively | A field-scoped device with no `fieldId` returns `VALIDATION_ERROR` with `field: 'field_id'` before cash moves. | `info-economy.ts#buy_sensor` :305–315 | source-verified |
| Unknown field refused non-destructively | `UNKNOWN_FIELD` before cash moves. | `info-economy.ts#buy_sensor` :316–327 | source-verified |
| Duplicate install refused non-destructively | `duplicateActiveSensor` matches active units by `sensorId` and scope (farm-wide units match any scope) and returns `DUPLICATE_SENSOR` with no state change. | `info-economy.ts#buy_sensor` :339–358; `info-sensors.ts#duplicateActiveSensor` :189–200 | source-verified |
| Unique id | `SEN-<sensorId>-<year>-<day>-<n>` from a high-water index of `info.sensors.length`; registry name uniqueness is separately asserted. | `info-economy.ts#buy_sensor` :387; `registry.ts` :908–917 | source-verified |

## Complete trace

- **Public action & schema:** `buy_sensor` (`sensorId`, `fieldId`/`field_id`, `quantity`), domain `observe`, phase `'*'`.
- **Registration / availability:** single entry at order 79; no phase lock beyond `'*'`, no `available`/`prerequisite` predicate; capacity/cash/owner-hour gates in handler.
- **Handler:** as Stage 1; binding path is `createInstalledSensor` + `toSensorState`.
- **Engine mutation:** two persisted seams; expiry mirrored from `addInfoDays(installedAt, 1_460)`.
- **Scheduler / Night caller:** none at bind time; drift night pass begins the first Night after install (`machinery-system.ts#advanceSensorDriftNight` call :682).
- **Persisted state & invariants:** `InstalledSensor.expiresYearIndex/expiresDay` and `SensorState.expiresYearIndex/expiresDay` are the expiry authorities reused by advice (`sensor-irrigation.ts#sensorExpired` :177–186) and NAV (`scoring.ts#sensorCapitalCents` :362–380).
- **Observation / alert:** `get_sensors` lists bound field and expiry; `recalibrate_sensor` resolves the bound id from `state.sensors`.
- **Ledger / NAV:** purchase ledger posting at bind (Stage 1).
- **Rejection codes:** `VALIDATION_ERROR`, `UNKNOWN_FIELD`, `DUPLICATE_SENSOR` (registered in `tool-codes.ts`).

## Resolved since prior audit

- Field-existence validation in `buy_sensor` before cash moves — confirmed live (historical fix retained).
- Unique bound id and non-destructive duplicate refusal — confirmed live.

## Open findings touching this stage

- **F-04 (Low)** — `createInstalledSensor` is called without `farm`, so `sensorAppliesToField`'s `farm.fields.some(...)` existence branch has no live caller; only the tool's manual check enforces a real field. The engine helper alone cannot reject an unbound/unknown field. Fix and regressions in findings-and-fixes.md.
