# Stage 2 — Install and binding

The gauge is a field device, so a field id is required and existence-checked before cash moves.
`createInstalledSensor` binds it with a unique id, and the duplicate guard is live. The guard still
runs only once per call, so `quantity > 1` can install several gauges on one field.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Field-device predicate | `sensorAppliesToField` `info-sensors.ts:117-126` | source-verified |
| Field required | `info-economy.ts:303-313` `VALIDATION_ERROR` | source-verified |
| Field exists | `info-economy.ts:314-325` `UNKNOWN_FIELD` | source-verified |
| Install + unique id | `createInstalledSensor` `info-sensors.ts:129-153`; id `info-economy.ts:367-373` | source-verified |
| Duplicate guard | `duplicateActiveSensor` `info-sensors.ts:171-182`; called `info-economy.ts:329-342` | source-verified |
| Multi-unit bypass | `quantity` 1..10 (`info-economy.ts:295-302`), one guard, `Array.from` (`367-374`) | source-verified |
| Dual persistence | `toSensorState` `info-records.ts:28-51`; `info-economy.ts:381-392` | source-verified |
| Coverage stored, not read | `info-sensors.ts:150`; `sensorNoiseMultiplier` `185-202`; `sensor-irrigation.ts:162-193` | source-verified |

## Trace

- Public action: `buy_sensor { sensorId: 'rain_gauge', fieldId }`.
- Handler → `createInstalledSensor` → `sensorAppliesToField` (farm argument omitted; the handler
  already validated the field).
- Engine mutation: two sensor lists grow; cash/hours debited once.
- Scheduler/Night: none.
- Persisted/invariants: unique ids; `assertSensors` `invariants-sensing-marketing-water.ts:84-112`.
- Observation: `get_sensors`.
- Ledger/NAV: cash debit; residual stage 5.
- Evidence: source-verified.

## Verdict

**Partially functional.** Single-unit binding and duplicate rejection work; multi-unit stacking
(RG-12) and unused coverage (RG-13) are the gaps.
