# Stage 2 - Install and binding

`createInstalledSensor` and `sensorAppliesToField` bind one probe to one real
field with a unique id; duplicates fail non-destructively (with one loophole).

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Binding authority | `sensorAppliesToField` | source-verified `src/farmbench/engine/info-sensors.ts:117-127` |
| Record builder | `createInstalledSensor` | source-verified `info-sensors.ts:129-157` |
| Field check | handler validates the field exists before cash moves | source-verified `src/farmbench/tools/registry/info-economy.ts:316-325` |
| Farm check in builder | `farm` argument is optional and not passed by `buy_sensor` | source-verified `info-economy.ts:369-376`, `info-sensors.ts:117-127` |
| Id | `SEN-<sensorId>-<year>-<day>-<index>` | source-verified `info-economy.ts:371` |
| Expiry | installed date + catalog lifetime | source-verified `info-sensors.ts:144-153` |
| Duplicate | `duplicateActiveSensor` over active sensors | source-verified `info-sensors.ts:171-183`, `info-economy.ts:331-342` |
| Expired handling | `activeSensors` filters by expiry for the info seam | source-verified `info-sensors.ts:160-170` |
| Mirror | `toSensorState` writes `active: true` with no expiry | source-verified `src/farmbench/tools/registry/info-records.ts:28-51` |
| Mirror shape | `SensorState` has no expiry field | source-verified `src/farmbench/engine/state/sensing-state.ts:17-43` |
| Removal | no tool removes a sensor | source-verified (no removal path; `info.sensors` only grows, `info-economy.ts:385`, `:390-393`) |

## Trace

`buy_sensor` -> field existence check -> duplicate check -> `createInstalledSensor`
(id, kind, field, install date, expiry, noise, coverage, cost) -> `toSensorState`
mirror (`active: true`, `accuracy: 1 - noise`, `drift: 0`) -> appended to
`info.sensors` and `state.sensors`.

## Gates

- Exposed: **pass**.
- Reachable: **pass**.
- Executed: **pass** - non-destructive refusal with `DUPLICATE_SENSOR`.
- Effective: **partial** (SMP-03) - the duplicate check does not see the
  `quantity` copies installed by the same call.
- Observable: **pass** - installed records returned.
- Durable: **partial** (SMP-01, SMP-04) - the mirror never expires or deactivates,
  and expired entries stay in the capped list forever.
