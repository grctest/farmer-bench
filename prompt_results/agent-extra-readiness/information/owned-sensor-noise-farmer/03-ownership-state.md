# Stage 3 — Ownership state

**Question:** does the purchase mark the sensor owned and persist it for later ticks?

## What works (source-verified)

- `src/farmbench/tools/registry/info-economy.ts#buy_sensor` writes the rich record into `extendedSystems.infoNetwork.sensors` via `withInfo(...)` (lines 399–402) using `createInstalledSensor` from `src/farmbench/engine/info-sensors.ts` (lines 147–171). The record carries `id`, `sensorId`, `kind`, `fieldId`, `installedAt`, `expiresYearIndex`, `expiresDay`, `noiseMultiplier`, `coverageAcres` and `costCents`.
- The same purchase mirrors each device into top-level `state.sensors` via `...installed.map(toSensorState)` (lines 403–410). `src/farmbench/tools/registry/info-records.ts#toSensorState` (lines 28–55) maps `sensorId` unchanged, sets `accuracy: 1 - noiseMultiplier`, `drift: 0`, `active: true` and mirrors expiry. This is the record the irrigation adviser, drift Night pass and NAV read.
- Both lists are canonical-state fields, so persisted snapshots and later ticks see them. `src/farmbench/engine/info-sensors.ts#activeSensors` (lines 174–187) filters by inclusive `infoNotExpired`; `duplicateActiveSensor` (lines 189–200) prevents a second active unit of the same sensor and scope.
- Drift persistence is live: `src/farmbench/engine/sensor-irrigation.ts#advanceSensorDriftNight` (lines 101–155) is called by `src/farmbench/engine/machinery-system.ts` line 682 on the Night tick, stamping `lastDriftYearIndex`/`lastDriftDay` once per day. `src/farmbench/tools/registry/machinery-repair.ts#recalibrate_sensor` (order 46.75, lines 649–699) reads `state.sensors` and calls `sensorRecalibrationAction` → `recalibrateSensor`, writing drift and accuracy back down for a posted fee.

## What is broken or missing

- **F3 (Medium): two stores, one invariant.** `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensors` (line 72, function at line 85) validates only `state.sensors`. Nothing validates `infoNetwork.sensors` or asserts that each active info record has a mirror row with the same `id`/`sensorId`/expiry (and vice versa). Live caller chain for the split: `buy_sensor` writes both stores; `sensorNoiseMultiplier`/`weatherSensorMultiplier`/`marketSensorMultiplier` and `informationNetworkSnapshot` read the info list, while `sensorIrrigationAdvice`, `advanceSensorDriftNight`, `recalibrateSensor` and `sensorCapitalCents` read the mirror. A snapshot transform or future writer that drops one list silently splits advice fidelity from NAV and drift recovery.
- Note: the two stores are *intentionally* different shapes (rich `InstalledSensor` vs bounded `SensorState`); the defect is the absence of a cross-check, not the duplication itself.

## How to fix

Add a hub invariant in `src/farmbench/engine/state/invariants-sensing-marketing-water.ts` beside `assertSensors`: for every active `state.extendedSystems?.infoNetwork?.sensors` row require a `state.sensors` row with equal `id`, `sensorId`, `installedYearIndex/installedDay` and expiry, and flag mirror rows with no info counterpart. Alternatively make `sensorIrrigationAdvice` and `sensorCapitalCents` consume `infoNetwork.sensors` as the single authority, deriving the bounded mirror on read.

## Doc cross-reference

`lat.md/information-programs.md#Sensors and subscriptions` states `createInstalledSensor` installs hardware and `sensorNoiseMultiplier` reduces error, and `lat.md/land-water.md#Farm utilities` states `sensorIrrigationAdvice` reads a bounded seeded reading whose error shrinks when an active probe is installed. Both are implemented, but through two state seams; the docs do not mention the split.
