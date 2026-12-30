# 03 — Ownership state

Question: does the purchase mark the sensor as owned and persist that state for later ticks?

## Contract

`lat.md/information-programs.md#Sensors and subscriptions` describes a closed catalogue with install dates and lifetimes. `lat.md/tool-plumbing.md:71` says `buy_sensor` writes the installed record and the pure `toSensorState` seam mapper carries `accuracy` as `1 - noiseMultiplier` and `drift: 0`.

## State written

- `extendedSystems.infoNetwork.sensors` stores the `InstalledSensor` records (`noiseMultiplier`, `installedAt`, `expiresYearIndex`, `expiresDay`, `costCents`, `coverageAcres`).
- `state.sensors` stores the mirrored `SensorState` records (`accuracy: 1 - noiseMultiplier`, `drift: 0`, `active: true`, expiry mirrored) — `toSensorState` (`src/farmbench/tools/registry/info-records.ts:28-55`), written by `buy_sensor` (`src/farmbench/tools/registry/info-economy.ts:401-414`).
- `activeSensors` (`src/farmbench/engine/info-sensors.ts:174`) filters by `infoNotExpired`; `sensorIrrigation` additionally checks `active`, catalog expiry, and outage (`src/farmbench/engine/sensor-irrigation.ts:170-196`).

## Fixed-seed runtime evidence (`--seed 1`)

`probes/probe-sensor-ab.seed1.ts` buys the probe at day 1, morning, then advances four `end_phase` calls to day 2, morning, and re-reads `get_sensors`:

- `persistence.clockAfter`: `{ yearIndex: 0, day: 2, phase: 'morning' }`
- `persistence.installedCount`: `1`
- `persistence.firstStillOwned`: `SEN-soil_moisture_probe-0-1-1`, `fieldId: 'F-001'`, `expiresYearIndex: 4`, `expiresDay: 1`, `noiseMultiplier: 0.62`.
- The following `navSnapshot` still carries the sensor bucket (`persistence.nav.navCents: 22053421`); `sensorCapitalCents` adds the `24000c` (see [07-nav-scoring.md](07-nav-scoring.md)).

The observation's `info.sensorCoverage` after the purchase shows `installedCount: 1` and the same sensor (`probe-sensor-ab.seed1.out` → `advice.sensorCoverage`).

## Notes

- The `active` flag itself is never cleared on expiry; expiry is derived from the mirrored expiry fields / catalog lifetime. This is intentional per `src/farmbench/engine/scoring.ts:389-404` and `src/farmbench/engine/sensor-irrigation.ts:179-194`. Within the 365-day season the shortest lifetime is `1,460` days, so no device expires in-year.
- No writer other than `buy_sensor` creates sensor records in `src/` (`rg` shows `state.sensors` mirror only in `info-economy.ts`).
- Drift is accrued nightly by `advanceSensorDriftNight` (`src/farmbench/engine/sensor-irrigation.ts:106`), called from `src/farmbench/engine/machinery-system.ts:734` on the night phase.

## Verdict

**Works.** Both sensor representations are written at purchase, mirror the same identity/expiry, and survive the phase clock into the next day.
