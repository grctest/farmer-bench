# Stage 2 — Install and binding

The probe is a field device (`coverageAcres = 60`), so `buy_sensor` requires a field id and validates
that the field exists before cash moves. `createInstalledSensor` binds the record to that field. The
duplicate guard exists and is live, but it runs once per call, so `quantity > 1` can install several
identical probes on one field.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Field-device predicate | `sensorAppliesToField` `info-sensors.ts:117-126` (`coverageAcres !== null` ⇒ field required) | source-verified |
| Install record + unique id | `createInstalledSensor` `info-sensors.ts:129-153`; id `SEN-...-${length+index+1}` `info-economy.ts:367-373` | source-verified |
| Field required before cash | `info-economy.ts:303-313` returns `VALIDATION_ERROR` when no field | source-verified |
| Field must exist | `info-economy.ts:314-325` returns `UNKNOWN_FIELD` | source-verified |
| Duplicate guard | `duplicateActiveSensor` `info-sensors.ts:171-182`, called at `info-economy.ts:329-342` (`DUPLICATE_SENSOR`) | source-verified |
| Bypass surface | `quantity` 1..10 validated at `info-economy.ts:295-302`; one guard, then `Array.from({length: quantity})` at `info-economy.ts:367-374` | source-verified |
| Dual persistence | `info.sensors` (`InstalledSensor`) and `state.sensors` via `toSensorState` (`info-records.ts:28-51`; `info-economy.ts:381-392`) | source-verified |
| Unbound/duplicate non-destructive failure | returns original `state` with a code, no cash move (`info-economy.ts:304-342`) | source-verified |
| Coverage unused by noise | `coverageAcres` stored (`info-sensors.ts:150`) but not read in `sensorNoiseMultiplier` (`info-sensors.ts:185-202`) or `moistureNoiseMultiplier` (`sensor-irrigation.ts:162-193`) | source-verified |

## Trace

- Public action: `buy_sensor { sensorId: 'soil_moisture_probe', fieldId }`.
- Handler → `createInstalledSensor` → `sensorDefinition` → `sensorAppliesToField` (farm argument is
  omitted at the call site, so existence rests on the earlier handler check).
- Engine mutation: two sensor lists grow; owner hours and cash are debited once for the call.
- Scheduler/Night: none.
- Persisted state/invariants: ids unique by construction; `assertSensors` enforces unique non-empty
  ids and bounded array (`invariants-sensing-marketing-water.ts:84-112`).
- Observation/alert: `get_sensors` shows field id, expiry and noise multiplier.
- Ledger/NAV: cash debit only; residual in stage 5.
- Evidence class: source-verified.

## Verdict

**Partially functional.** Normal single-unit install/binding and duplicate rejection work. Two gaps:
multi-unit duplicate stacking (SMP-04) and published `coverageAcres` never constraining the benefit
(SMP-05).
