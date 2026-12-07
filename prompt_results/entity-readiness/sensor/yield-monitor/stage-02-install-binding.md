# Stage 2 - Install and binding

`createInstalledSensor` binds one monitor to one real field with a generated unique id;
duplicate and unbound installs fail non-destructively.

## Evidence matrix

| Gate | Result | Evidence (file:line) | Evidence class |
| --- | --- | --- | --- |
| Exposed | Pass | `buy_sensor` schema admits `fieldId`/`field_id`, input-schema-fallbacks.json tools.buy_sensor | source-verified |
| Reachable - field required | Pass | field devices require a field assignment, info-economy.ts:304-313 | source-verified |
| Reachable - field must exist | Pass | `UNKNOWN_FIELD` when not found, info-economy.ts:314-325 | source-verified |
| Executed - binding | Pass | `sensorAppliesToField` + `createInstalledSensor`, info-sensors.ts:117-153; called info-economy.ts:367-374 | source-verified |
| Executed - unique id | Pass | id template includes year, day and running index, info-economy.ts:369 | source-verified |
| Executed - duplicate | Pass (per call) | `duplicateActiveSensor` -> `DUPLICATE_SENSOR`, info-economy.ts:329-342; info-sensors.ts:171-182 | source-verified |
| Effective - farm check | Partial | `createInstalledSensor` is called without `farm` (info-economy.ts:368-373), so `sensorAppliesToField` returns true for any non-null field (info-sensors.ts:122-125); the handler's own lookup is the real guard | source-verified |
| Observable - rejection | Pass | specific codes `VALIDATION_ERROR`/`UNKNOWN_FIELD`/`DUPLICATE_SENSOR`/`LIMIT_REACHED`, state returned unchanged | source-verified |
| Settled | Pass | cash and owner hours charged only after all guards, info-economy.ts:361-380 | source-verified |
| Repeatable - capacity | Partial | `MAX_SENSORS` counts `(info.sensors ?? []).length`, including expired rows that are never pruned, info-economy.ts:343-349; info-sensors.ts:156-169 | source-verified |

## Trace

- Public tool/action: `buy_sensor` (info-economy.ts:273).
- Registration/availability: phase `*`, domain `observe`, no predicate.
- Handler: info-economy.ts:279-406.
- Engine mutation: `createInstalledSensor` (info-sensors.ts:129-153); mirrors written at
  info-economy.ts:381-392.
- Scheduler/Night: none.
- Persisted state/invariants: `info.sensors` (expiry-bearing `InstalledSensor`) and
  `state.sensors` (expiry-less `SensorState`); `assertSensors` bounds both arrays.
- Observation/alert: `get_sensors` `expired` list, info-economy.ts:426-428.
- Ledger/NAV: see stage 5.
- Symbols: `createInstalledSensor`, `sensorAppliesToField`, `duplicateActiveSensor`,
  `toSensorState`.
- Evidence class: source-verified; runtime not re-probed.

## Notes

Duplicate installs are now guarded in `buy_sensor` (info-economy.ts:329-342), so the prompt's
"no live caller" caveat for `duplicateActiveSensor` is stale. Two residual defects remain:

1. The duplicate check runs once before a `quantity`-sized install loop, so `quantity: 2` installs
   two identical field monitors in one call. Noise does not stack (`sensorNoiseMultiplier` keys on
   `sensorId:fieldId`, info-sensors.ts:192-199), but slots and NAV rows are consumed (YM-06).
2. Expired `info.sensors` rows are never removed, so lifetime-expired devices permanently occupy
   the 40-slot budget (YM-01).
