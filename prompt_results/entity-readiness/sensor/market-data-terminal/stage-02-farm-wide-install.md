# Stage 2 - Farm-wide install

`createInstalledSensor` installs one terminal with a unique id and no field binding; duplicate
installs fail non-destructively.

## Evidence matrix

| Gate | Result | Evidence (file:line) | Evidence class |
| --- | --- | --- | --- |
| Exposed | Pass | `buy_sensor` schema, input-schema-fallbacks.json tools.buy_sensor | source-verified |
| Reachable - no field needed | Pass | `coverageAcres: null` so no field assignment is required, info-sensors.ts:89; handler only requires field for field devices, info-economy.ts:304-313 | source-verified |
| Executed - binding | Pass | `sensorAppliesToField` returns true for farm-wide, info-sensors.ts:122; `createInstalledSensor` info-economy.ts:367-374 | source-verified |
| Executed - unique id | Pass | id includes year/day/index, info-economy.ts:369 | source-verified |
| Executed - duplicate | Pass | `duplicateActiveSensor` matches farm-wide by `coverageAcres === null`, info-sensors.ts:177-181; guard info-economy.ts:329-342 | source-verified |
| Effective - one terminal | Pass | `sensorNoiseMultiplier` dedupes by `sensorId:*`, info-sensors.ts:196-199 | source-verified |
| Observable | Pass | `get_sensors` active/expired, info-economy.ts:425-428 | source-verified |
| Repeatable - capacity | Partial | `MAX_SENSORS` counts unpruned expired rows, info-economy.ts:343-349 | source-verified |

## Trace

- Public tool/action: `buy_sensor` (info-economy.ts:273).
- Registration/availability: phase `*`, observe domain, no predicate.
- Handler: info-economy.ts:279-406.
- Engine mutation: `createInstalledSensor` (info-sensors.ts:129-153).
- Scheduler/Night: none.
- Persisted state/invariants: `infoNetwork.sensors` (expiry) and `state.sensors`
  (`SensorState`, market_terminal mapped to kind `imagery`, info-records.ts:34-35).
- Observation/alert: `get_sensors`.
- Ledger/NAV: stage 5.
- Symbols: `createInstalledSensor`, `sensorAppliesToField`, `duplicateActiveSensor`,
  `toSensorState`.
- Evidence class: source-verified; runtime not re-probed.

## Notes

Farm-wide install is correct: no field is required and a second terminal on the farm is blocked
by `DUPLICATE_SENSOR`. The prompt caveat that `duplicateActiveSensor` has no live caller is
stale (info-economy.ts:329-342). Capacity and expiry defects are shared with all sensors
(MT-01, MT-02).
