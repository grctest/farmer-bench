# 02 — Purchase

Question: is `buy_sensor` from `infoEconomyToolEntries` exposed, routed and a real cash debit under a fixed `--seed 1`?

## Contract

`lat.md/information-programs.md#Sensors and subscriptions` (`lat.md/information-programs.md:21-27`) says `createInstalledSensor` installs catalog hardware and `lat.md/tool-plumbing.md:71` says `buy_sensor` validates ids against the catalogue, requires a field assignment for field-scoped devices, and charges cash and owner hours.

## Code path

- Registry: `infoEconomyToolEntries` (`src/farmbench/tools/registry/info-economy.ts:271`), entry `buy_sensor` (`:275`), `domain: 'observe'`, `phase: '*'`.
- Router: included in the aggregate registry (`src/farmbench/tools/registry.ts:146,224`).
- Validation: `sensorDefinition` (`src/farmbench/engine/info-sensors.ts:126`) rejects unknown ids with `UNKNOWN_ID`; quantity 1–10; field devices require `fieldId` (`coverageAcres !== null`); duplicate active sensor rejected by `duplicateActiveSensor` (`src/farmbench/engine/info-sensors.ts:189`); `MAX_SENSORS = 40`; cash and owner-hour checks.
- Debit: `payCash` (`src/farmbench/tools/registry/info-common.ts:55`) posts a balanced ledger entry debit `equipment` / credit `cash` and rewrites `finance.cashCents`.
- Install: `createInstalledSensor` (`src/farmbench/engine/info-sensors.ts:147`) builds the `InstalledSensor`; `buy_sensor` persists it into `extendedSystems.infoNetwork.sensors` and mirrors it into `state.sensors` through `toSensorState` (`src/farmbench/tools/registry/info-records.ts:28`) (`src/farmbench/tools/registry/info-economy.ts:387-414`).

## Fixed-seed runtime evidence (`--seed 1`)

`probes/probe-sensor-ab.seed1.out` → `purchase`:

| Field | Observed |
|---|---|
| `code` | `OK` |
| `costCents` | `24000` |
| `ownerHours` | `1.5` |
| `cashBeforeCents` → `cashAfterCents` | `10000000` → `9976000` |
| `cashDeltaCents` | `-24000` |
| `infoSensors` / `stateSensors` | `1` / `1` |

The mirror record carries `sensorId: 'soil_moisture_probe'`, `kind: 'soil_probe'`, `fieldId: 'F-001'`, `expiresYearIndex: 4`, `expiresDay: 1`, `accuracy: 0.38`, `drift: 0`, `active: true`.

A second purchase in `probes/probe-sensor-settlement.seed1.out` bought `soil_moisture_probe` (`24000c`) plus `farm_weather_station` (`65000c`), leaving `cashCents: 9911000` and `stateSensors: 2` / `infoSensors: 2` (total `89000c`), confirming the debit is one-for-one with the catalogue price.

The duplicate guard is also covered by the existing suite (`tests/duplicate-installs.test.ts`).

## Verdict

**Works.** `buy_sensor` is exposed, routed, validates input, debits cash and owner hours, and writes both sensor records.
