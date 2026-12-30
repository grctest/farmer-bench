# Stage 2 — Install and binding

## Scope

`createInstalledSensor` binds one gauge to one real field with a unique id;
duplicate or unbound installs fail non-destructively.

## Trace

### Exposed / Reachable

- `buy_sensor` (order 79) accepts `fieldId|field|field_id`; the rain gauge is a
  field device (`coverageAcres: 80`), so `fieldId` is mandatory.
- `get_sensors` (order 79.5) reads the persisted installs back, exposing
  `id`, `sensorId`, `kind`, `fieldId`, expiry (`expiresYearIndex`,
  `expiresDay`), `noiseMultiplier`, `coverageAcres`, `costCents`.

### Executed

`src/farmbench/engine/info-sensors.ts#createInstalledSensor`:

- resolves the catalog row through `sensorDefinition`, throwing `RangeError`
  on an unknown id;
- calls `sensorAppliesToField(sensor, fieldId, farm)` which refuses a field
  device with `fieldId === null`;
- computes expiry via `addInfoDays(installedAt, sensor.lifetimeDays)` — the
  expiry is derived, never caller-supplied;
- copies `kind`, `noiseMultiplier`, `coverageAcres`, `costCents` from the
  catalog row so a later read cannot be spoofed by the caller.

Two-layer field validation:

1. `buy_sensor` checks `state.fields.find(...)` before cash moves and returns
   `UNKNOWN_FIELD` (`info-economy.ts` order 79).
2. `createInstalledSensor` itself refuses a `null` field for a field device.
   (The handler does not pass `farm` into `createInstalledSensor`; the outer
   `UNKNOWN_FIELD` check is the authoritative existence gate.)

Uniqueness:

- Install id: `SEN-${sensor.id}-${yearIndex}-${day}-${sensors.length + index + 1}`.
- Guard: `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor` scoped by
  `(sensorId, fieldId)` using `activeSensors` (expiry-aware). A second active
  gauge on the same field returns `DUPLICATE_SENSOR` with **no** cash debit, no
  owner hours and no record append (pinned by
  `tests/duplicate-installs.test.ts` — committed-artifact evidence).
- `quantity > 1` is refused as `DUPLICATE_SENSOR` (`one active unit per sensor
  and scope`); the prompt's earlier "quantity bypasses the duplicate guard"
  caveat does **not** hold in current source.

`toSensorState` (`src/farmbench/tools/registry/info-records.ts`) mirrors each
install into `state.sensors` with `kind` mapped from the public
`InstalledSensor` kind:

| Catalog `kind` | `SensorState.kind` |
|---|---|
| `field_sensor` + `sensorId === 'rain_gauge'` | `soil_moisture` |
| `field_sensor` (other) | `yield_monitor` |
| `soil_probe` | `soil_probe` |
| `weather_station` | `weather_station` |
| `market_terminal` | `imagery` |

So the installed rain gauge lands in the state seam as `kind: 'soil_moisture'`,
`accuracy: 1 - 0.72 = 0.28`, `drift: 0`, `active: true`, `coverageAcres: 80`.

### Effective

The install record is what the noise bands and NAV bucket read; the field
binding controls whether the gauge contributes on a given field
(`sensorNoiseMultiplier` and `moistureNoiseMultiplier` skip sensors bound to a
different field).

### Observable and recoverable

- `get_sensors` lists active installs and the `expired` tail separately.
- `get_observation` publishes `sensorCoverage.sensors` for the first eight
  devices with id, sensorId, kind, fieldId, coverageAcres, noiseMultiplier.
- `recalibrate_sensor` (`src/farmbench/tools/registry/machinery-repair.ts`,
  order 46.75) is offered for `soil_probe`, `soil_moisture` and
  `weather_station` — the rain gauge's mirrored `soil_moisture` kind is
  therefore recalibratable, which is consistent with the mirrored kind but
  inconsistent with the catalog description (the gauge is a rain gauge, not a
  moisture probe). See RG-04.

### Settled and durable

Persisted on both `state.extendedSystems.infoNetwork.sensors` and
`state.sensors`; see [stage-5](stage-5-settlement-and-recurrence.md).

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `createInstalledSensor` requires a real field for a field device | source-verified | `engine/info-sensors.ts#createInstalledSensor`, `#sensorAppliesToField` |
| `buy_sensor` validates field existence before cash moves | source-verified | `tools/registry/info-economy.ts` order 79 |
| Duplicate active gauge refused without debit or hours | source-verified + committed-artifact | `#duplicateActiveSensor`; `tests/duplicate-installs.test.ts` |
| Install ids are unique across repeated purchases | source-verified | id template in order 79 (`sensors.length + index + 1`) |
| `quantity > 1` refused with `DUPLICATE_SENSOR` | source-verified | order 79 guard |
| Rain gauge mirrors to `SensorState.kind: 'soil_moisture'` | source-verified | `tools/registry/info-records.ts#toSensorState` |

## Status

**Fully functional** (source-verified): bind, uniqueness and non-destructive
refusals are all present in current source. The `kind` mirroring choice is
recorded under RG-04 rather than as an install defect. Not runtime-probed.
