# 01 — Orientation

Question: do observation tools surface purchasable sensors, their noise effect and the `buy_sensor` enabling tool?

## Contract

The design docs place sensor hardware in a closed catalogue and say the compact `info` observation slice labels the combined noise multiplier and each read's precision as an advisory projection (`settlementInput: false`) — `lat.md/information-programs.md#Sensors and subscriptions` (`lat.md/information-programs.md:21-27`), `lat.md/tool-plumbing.md:71`, `lat.md/land-water.md#Farm utilities` (`lat.md/land-water.md:85`). The tool group is `infoEconomyToolEntries` (`src/farmbench/tools/registry/info-economy.ts:271`).

## What is exposed

- `get_observation` includes `catalogues.sensors` — the five `SENSOR_CATALOG` entries with `id`, `name`, `kind`, `costCents`, `installOwnerHours`, `coverageAcres`, `lifetimeDays`, `noiseMultiplier` and `description` (`src/farmbench/engine/observe.ts:513-523`, catalogue assembled in `src/farmbench/engine/info-sensors.ts:34`). Evidence: `runtime-probed` (`probe-sensor-ab.seed1.out` → `orientation.observationHasSensorCatalogue: true`, first entry `rain_gauge`, `costCents: 18000`, `noiseMultiplier: 0.72`).
- `buy_sensor` and `get_sensors` are in `infoEconomyToolEntries` (`src/farmbench/tools/registry/info-economy.ts:275,430`) and are admitted by `availableToolsForState` for the morning phase (`src/farmbench/tools/registry.ts:1092`). Evidence: `runtime-probed` (`orientation.buySensorRegistered: true`, `getSensorsRegistered: true`).
- `get_info_network` (`src/farmbench/tools/registry/observe.ts:1625`) calls `informationNetworkSnapshot` (`src/farmbench/tools/registry/info-economy.ts:139`), which returns `sensors`, `installedSensorCount` and the full `catalogue.sensors` (`catalogue` built at `src/farmbench/tools/registry/info-economy.ts:132`). Evidence: `runtime-probed` (`orientation.infoNetworkTool.hasSensors: true`).
- `get_sensors` returns the active installed sensors, `expired`, the catalogue and `residualBySensorId`; installed count was `0` at tick 0. Evidence: `runtime-probed` (`orientation.getSensorsTool`).
- `get_value_of_information` (`src/farmbench/tools/registry/info-value.ts:80`) is the one surface that explicitly names the enabling tool: `pricing.sensors[].enablingTool = 'buy_sensor'` (`src/farmbench/tools/registry/info-value.ts:186-193`). Evidence: `runtime-probed` (`orientation.valueOfInformation.firstPricingSensor.enablingTool: 'buy_sensor'`).

## Gaps

- **No enabling-tool pointer on the primary sensor surfaces (F-04).** `get_observation`'s combined `catalogues.enablingTool` names `release_beneficials`, not `buy_sensor`; `get_info_network` and `get_sensors` omit any `enablingTool` field for sensors. An agent reading the observation catalogue sees the prices and multipliers but must discover `buy_sensor` from the tool list or from `get_value_of_information`. Evidence: `source-verified` (`src/farmbench/engine/observe.ts:513-523`, `src/farmbench/tools/registry/info-economy.ts:430-456`) and `runtime-probed` (`orientation.observationCatalogueEnablingTool: 'release_beneficials'`, `infoNetworkTool.enablingToolOnSnapshot: null`, `getSensorsTool.enablingTool: null`).
- **No `info` observation slice before the first info write (F-05).** At tick 0 `extendedSystems.infoNetwork` is undefined, so `buildObservation` omits the whole `info` object (`src/farmbench/engine/observe.ts:5632-5634,6017`); installed sensors, `sensorCoverage` and the sensor noise multipliers are invisible in `get_observation` until a sensor is bought. Evidence: `runtime-probed` (`orientation.observationInfoSlicePresentBeforeAnyInfoCall: false`); after purchase the same read has `info.sensorCoverage` with the installed sensor (`probe-sensor-ab.seed1.out` → `advice.sensorCoverage`).

## Verdict

**Partial / works.** The catalogue, costs, noise multipliers, `buy_sensor` registration and `get_sensors`/`get_info_network` readouts are all exposed. Two orientation gaps remain: the sensor catalogue lacks an `enablingTool: 'buy_sensor'` pointer outside `get_value_of_information`, and the observation `info` slice only appears after the first info mutation.
