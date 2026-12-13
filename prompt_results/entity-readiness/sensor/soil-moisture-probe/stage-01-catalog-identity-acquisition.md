# Stage 1 - Catalog identity and acquisition

The `SENSOR_CATALOG` row with accuracy, price and focuses is exposed through
`get_sensors` and `buy_sensor`; no caller-forged id or price is accepted.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Catalog authority | `SENSOR_CATALOG` | source-verified `src/farmbench/engine/info-sensors.ts:34-97` |
| Probe row | id `soil_moisture_probe`, soil_probe, 24,000c, 1.5 h, 60 ac, 1,460 d, 0.62 | source-verified `info-sensors.ts:48-58` |
| Lookup | `sensorDefinition` throws on unknown id | source-verified `info-sensors.ts:106-112` |
| Buy tool | `buy_sensor` (observe, phase `*`) | source-verified `src/farmbench/tools/registry/info-economy.ts:274-400` |
| Unknown id | `UNKNOWN_ID` with the available list | source-verified `info-economy.ts:287-294` |
| Caller price | no price argument read | source-verified `info-economy.ts:282-398` |
| Quantity | integer 1..10 | source-verified `info-economy.ts:296-303` |
| Field requirement | field devices require `field_id` | source-verified `info-economy.ts:304-315` |
| Field existence | validated against `state.fields` | source-verified `info-economy.ts:316-325` |
| Duplicate guard | `duplicateActiveSensor` -> `DUPLICATE_SENSOR` | source-verified `info-economy.ts:331-342`, `info-sensors.ts:171-183` |
| Cap | `MAX_SENSORS = 40` over the whole list | source-verified `info-economy.ts:111`, `:344-349` |
| Cash and hours | cost x quantity, owner install hours | source-verified `info-economy.ts:351-372` |
| Read tool | `get_sensors` lists active, expired, catalog and residuals | source-verified `info-economy.ts:414-440` |

## Trace

`buy_sensor` -> `sensorDefinition(sensorId)` from the catalog (no caller price)
-> quantity/field validation against state -> duplicate and cap gates -> cash and
owner-hours gates -> `createInstalledSensor` per unit -> cash posted to
`equipment` and hours recorded -> installed records appended to both the info
seam and the `SensorState` mirror.

## Gates

- Exposed: **pass** - one `buy_sensor` entry, one `get_sensors` entry.
- Reachable: **pass** - cash plus a real field.
- Executed: **pass** - real cash and hour postings.
- Effective: **partial** (SMP-03) - the duplicate guard runs once per call while
  `quantity` up to 10 installs identical probes; the irrigation multiplier
  multiplies every one of them.
- Observable: **pass** - catalog and residuals reported.
- Durable: **pass** - records persist on `extendedSystems.info` and `state.sensors`.
