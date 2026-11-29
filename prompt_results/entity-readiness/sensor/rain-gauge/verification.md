# Verification — rain gauge

## Frame

Seed **7**, ruleset `standard`, one field-bound gauge, horizon 365 days / 1460 ticks. Source-only: no `bun test`, check chain, dispatcher probe or live provider. Runtime **not re-probed**; economics **not verifiable**.

## Evidence classes

| Class | Instances |
|---|---|
| source-verified | All stage matrices, findings and symbol citations |
| committed-artifact | `lat.md/information-programs.md`, `lat.md/catalog-domains.md`, `lat.md/precision-agronomy.md`, README, CHANGELOG |
| runtime-probed | None |
| historical | Prior reports — used only as probe candidates |

## Source symbols read

`info-sensors.ts` (`SENSOR_CATALOG`, `sensorDefinition`, `sensorAppliesToField`, `createInstalledSensor`, `sensorNoiseMultiplier`, `sensorKindsForFocus`, `sensorResidualCents`), `tools/registry/info-economy.ts#buy_sensor/#get_sensors`, `tools/registry/info-records.ts#toSensorState:28-50`, `sensor-irrigation.ts#moistureNoiseMultiplier:32-62`, `tools/registry/field-work.ts:555`, `engine/scoring.ts:232-238`.

## Gap re-verification summary

| Prompt stage | Current source | Disposition |
|---|---|---|
| Catalog identity | live row, catalog price/scope | **resolved** |
| Install/binding | field validated, unique id | **resolved** |
| Honest error band | 0.72 → 0.92; scope mismatch | **open RG-01/RG-02/RG-03** |
| Decision reach | scouting + irrigation live | **resolved** (scope wider) |
| Settlement/recurrence | one cash, NAV via public kind | **resolved** (RG-03 alias) |

No source, test, config, `lat.md`, prompt, golden or reference artifact was modified.
