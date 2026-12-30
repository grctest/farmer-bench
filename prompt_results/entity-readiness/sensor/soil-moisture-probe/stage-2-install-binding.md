# Stage 2 — Install and binding

Evidence class: `source-verified`.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | PASS | `createInstalledSensor` / `sensorAppliesToField` live in the acquisition path | source-verified |
| Reachable | PASS | field existence validated in `buy_sensor`; unbound field devices refused before cash | source-verified |
| Executed | PASS | unique `SEN-…` id, expiry mirrored, both seams written | source-verified |
| Effective | PARTIAL | one probe binds to one field and one scope; `coverageAcres` is not enforced anywhere | source-verified |
| Observable | PARTIAL | binding visible in `get_sensors` and `irrigationAdvice.sensorDerived`; drift/accuracy are not | source-verified |
| Settled and durable | PASS | sensor records persist in `info.sensors` and `state.sensors`; history is not pruned | source-verified |
| Repeatable and economical | PASS | duplicate/quantity guards; a second identical probe on the same field is refused | source-verified |

## Trace

- **Constructor** — `src/farmbench/engine/info-sensors.ts#createInstalledSensor`: resolves `sensorDefinition(sensorId)`, checks `sensorAppliesToField`, computes `expires = addInfoDays(installedAt, lifetimeDays)`, returns `InstalledSensor` with `noiseMultiplier`, `coverageAcres`, `costCents`.
- **Binding predicate** — `sensorAppliesToField(sensor, fieldId, farm)`: farm-wide devices (`coverageAcres === null`) always apply; field devices require a non-null `fieldId`; when `farm` is supplied, the field must exist. On the `buy_sensor` path `farm` is not passed (`registry/info-economy.ts` ~386), so field existence is carried by the handler's earlier `state.fields.find` check instead — behaviourally equivalent, but the helper's farm check is dead on this caller.
- **Unique id** — `SEN-${sensor.id}-${yearIndex}-${day}-${(info.sensors?.length ?? 0) + index + 1}`. There is no removal path for `info.sensors`, so the count is monotonic and ids stay unique; `assertSensors` also asserts id uniqueness.
- **Duplicate / unbound / over-capacity refusals (non-destructive)** — `DUPLICATE_SENSOR`, `VALIDATION_ERROR` (no field), `UNKNOWN_FIELD`, `LIMIT_REACHED`, `INSUFFICIENT_FUNDS`, `NO_OPERATOR` all return the original `state` unchanged and before any ledger write.
- **Scope stored** — `fieldScope = coverageAcres === null || fieldId.length === 0 ? null : fieldId`; a farm-wide device passed with a field is stored farm-wide (so a later replacement is not refused as a duplicate).
- **Engine mutation** — `info.sensors` and `state.sensors` both receive the record in the same invocation; `toSensorState` (`info-records.ts:28`) maps `soil_probe` → `soil_probe`, sets `accuracy = 1 − noiseMultiplier`, `drift = 0`, `active = true`, and mirrors the catalog expiry.
- **Observation** — `get_sensors` returns `sensors`, `expired`, `catalogue`, `catalogAuthority`, `residualBySensorId`. `get_observation` publishes per-field `irrigationAdvice.sensorDerived` and `sensorCount` from `moistureSensorCoverage(state.sensors, field.id, current)` (`sensor-irrigation.ts`). `get_observation.infoNetwork.sensorCoverage` shows `marketNoiseMultiplier`, `weatherNoiseMultiplier`, and the first 8 sensors from the **info** seam only.
- **Invariants** — `assertSensors` validates the array shape and per-record fields; it does not assert `sensor.fieldId` exists in `state.fields` nor `sensor.sensorId` is a catalog id (SENS-07).
- **Durability** — the records live in the persisted `FarmState` (`state.sensors`, `info.sensors`) and are hashed with the state; no year-boundary clearing exists, and expiry is judged at read time.

## Verdict for this stage

Install and binding work and fail closed. Open findings: SENS-04 (`coverageAcres` unenforced), SENS-03 (drift/accuracy invisible to `get_sensors` and the observation sensor block).
