# Verification — soil-moisture probe

## Frame

Seed **7**, ruleset `standard`, default opening (one field, cash to buy a probe), horizon 365 days / 1460 ticks. Source-only: no `bun test`, check chain, dispatcher probe or live provider. Runtime **not re-probed**; economics **not verifiable**.

## Evidence classes

| Class | Instances |
|---|---|
| source-verified | All stage matrices, findings, symbol citations |
| committed-artifact | `lat.md/information-programs.md`, `lat.md/catalog-domains.md`, README, CHANGELOG (context only) |
| runtime-probed | None |
| historical | Prior reports — used only for now-fixed list |

## Source symbols read

`engine/info-sensors.ts` (`SENSOR_CATALOG`, `sensorDefinition`, `sensorAppliesToField`, `createInstalledSensor`, `activeSensors`, `sensorNoiseMultiplier`, `sensorResidualCents`), `tools/registry/info-economy.ts#buy_sensor/#get_sensors`, `tools/registry/info-records.ts#toSensorState:47`, `engine/sensor-irrigation.ts` (`moistureNoiseMultiplier`, `sensorIrrigationAdvice`, constants), `tools/registry/crop-animal-expansion.ts#schedule_irrigation:285-320`, `engine/variable-irrigation.ts#settleVariableIrrigation`, `engine/water-rights.ts:1186-1236`, `engine/scoring.ts:236`, `engine/state/invariants-*.ts`.

## Gap re-verification summary

| Prompt stage | Current source | Disposition |
|---|---|---|
| Catalog identity/acquisition | live, catalog-derived price/id | verified; SM-03 doc drift |
| Install/binding | field validated by handler, not helper | **partial SM-02** |
| Honest error band | published 0.62 → applied 0.82 | **open SM-01** |
| Decision reach | `schedule_irrigation` → gated work order | **resolved** |
| Settlement/recurrence | per-zone once-only settlement | verified |

No source, test, config, `lat.md`, prompt or reference artifact was modified.
