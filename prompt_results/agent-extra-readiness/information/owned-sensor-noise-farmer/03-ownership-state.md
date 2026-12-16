# Stage 3 — Ownership state

Question: does the purchase mark the sensor as owned and persist that state for later ticks?

## What works

- `createInstalledSensor` (`src/farmbench/engine/info-sensors.ts`) builds a bounded `InstalledSensor` with id, catalog id, kind, optional field, install date, expiry from `lifetimeDays`, the catalog `noiseMultiplier`, coverage and cost (source-verified).
- The handler appends those records to `extendedSystems.infoNetwork.sensors` and a `SensorState` mirror to `state.sensors` via `toSensorState` (`src/farmbench/tools/registry/info-records.ts`), then persists both through `withInfo` / state spread.
- Expiry is honoured by `activeSensors` (info store) and `sensorExpired` (mirror).

## What is broken or missing

- Two stores hold the same fact with different readers: `sensorNoiseMultiplier` (weather/market/advice fidelity, scouting, strip trials) reads `infoNetwork.sensors`, while `sensorIrrigationAdvice` and `sensorCapitalCents` read `state.sensors`. `assertSensors(state.sensors)` validates only the mirror (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts` line 71); no invariant cross-checks the info list (see F1).
- The mirror's `active` flag is never cleared on expiry (documented in `sensor-irrigation.ts#sensorExpired`), so "owned but expired" exists in two different encodings.

## Evidence

- Source-verified: `info-sensors.ts#createInstalledSensor`; `info-economy.ts` lines ~386–420; `info-records.ts#toSensorState`; `invariants-sensing-marketing-water.ts` line 71.
