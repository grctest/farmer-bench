# Stage 2 - Farm-wide binding

`createInstalledSensor` installs one station with a unique id and a farm-wide
focus, without pretending it is field-bound; duplicate installs fail
non-destructively. An optional field id silently defeats the farm-wide scope.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Binding authority | `sensorAppliesToField` | source-verified `src/farmbench/engine/info-sensors.ts:117-127` |
| Farm-wide rule | `coverageAcres === null` -> applies regardless of field | source-verified `info-sensors.ts:123` |
| Install builder | `createInstalledSensor` | source-verified `info-sensors.ts:129-157` |
| Field requirement | none for the station (coverage null) | source-verified `src/farmbench/tools/registry/info-economy.ts:304-315` |
| Optional field id | accepted, validated, then persisted on the station | source-verified `info-economy.ts:304-325`, `:369-376` |
| Farm-wide band | `weatherSensorMultiplier` passes `fieldId = null` | source-verified `info-sensors.ts:234-239`
| Band filter | a station with a non-null `fieldId` is skipped for `fieldId = null` | source-verified `info-sensors.ts:193-201` |
| Unique id | `SEN-<sensorId>-<year>-<day>-<index>` | source-verified `info-economy.ts:371` |
| Duplicate guard | `duplicateActiveSensor` -> `DUPLICATE_SENSOR` | source-verified `info-economy.ts:331-342`, `info-sensors.ts:171-183` |
| Quantity loophole | `quantity` 1..10 installs copies in one call | source-verified `info-economy.ts:296-303`, `:369-376` |

## Trace

`buy_sensor` for `farm_weather_station` needs no field id (`coverageAcres` is
null). If the caller supplies one anyway, it is validated against the field list
and passed into `createInstalledSensor`, so the station record carries
`fieldId: <field>`. `weatherSensorMultiplier` then calls `sensorNoiseMultiplier`
with `fieldId = null`; the filter `sensor.fieldId !== null && sensor.fieldId !== fieldId`
skips the station, so forecast confidence, imagery and advice get **no**
weather-station benefit. Only scouting (and irrigation, through the mirror) for
that one field still sees it.

## Gates

- Exposed: **pass**.
- Reachable: **pass** - no field required.
- Executed: **pass** - duplicate refusal is non-destructive for one unit.
- Effective: **partial** (WST-01) - farm-wide scope is silently narrowed by an
  optional argument; the caller gets `OK` with no warning.
- Observable: **pass** - `get_sensors` shows the covered field.
- Durable: **pass** - the record persists.
