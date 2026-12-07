# Stage 2 — Farm-wide binding

`farm_weather_station` has `coverageAcres: null`, so `buy_sensor` does **not require** a field id. But
it also does not reject one: when a caller supplies `fieldId`, `createInstalledSensor` stores it and
the station becomes field-scoped for the farm-wide weather multiplier. That is a real binding defect,
not merely a cosmetic label.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Farm-wide predicate | `sensorAppliesToField` `info-sensors.ts:117-126` (`coverageAcres === null` ⇒ true) | source-verified |
| Field only required for field devices | `info-economy.ts:303-313` | source-verified |
| Field id still accepted/stored for farm-wide devices | `info-economy.ts:303-325`, `328`, `368-373`; `createInstalledSensor` `info-sensors.ts:129-153` | source-verified |
| Farm-wide weather query uses `fieldId = null` | `weatherSensorMultiplier` `info-sensors.ts:234-239` | source-verified |
| Field-scoped sensor is skipped for that query | `sensorNoiseMultiplier` `info-sensors.ts:195` (`sensor.fieldId !== null && sensor.fieldId !== fieldId` ⇒ continue) | source-verified |
| Duplicate guard | `duplicateActiveSensor` `info-sensors.ts:171-182` (farm-wide matches any active station), called `info-economy.ts:329-342` | source-verified |
| Multi-unit bypass | one guard then `Array.from({length: quantity})` (`info-economy.ts:295-302`, `367-374`) | source-verified |
| Dual persistence | `toSensorState` `info-records.ts:28-51`; `state.sensors` `info-economy.ts:386-392` | source-verified |

## Trace

- Public action: `buy_sensor { sensorId, fieldId? , quantity? }`.
- Handler: field-existence check → duplicate check → `createInstalledSensor` → cash/hours.
- Engine mutation: station record with `fieldId` copied from the argument.
- Scheduler/Night: none.
- Persisted/invariants: unique ids; `fieldId` optional and non-empty when present
  (`invariants-sensing-marketing-water.ts:98`).
- Observation: `get_sensors` shows the field id on a "farm-wide" device.
- Ledger/NAV: cash debit; residual stage 5.
- Evidence: source-verified.

## Verdict

**Partially functional.** A station bought with no field id is correctly farm-wide and the duplicate
guard rejects a second farm-wide station. Supplying `field_id` silently narrows it (WST-10, High), and
`quantity > 1` installs duplicates (WST-14, Medium).
