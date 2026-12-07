# Verification - `market_terminal`

## Fixed setup

- Seed: 42
- Ruleset: current (`src/farmbench` as checked out)
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe, test run, model provider or lat CLI; `rg`
  and the lat CLI are not installed here).

## What was verified (source-verified)

- Catalog/acquisition: `SENSOR_CATALOG` market_terminal (info-sensors.ts:83-94),
  `buy_sensor` (info-economy.ts:279-406), `get_sensors` (:412-447).
- Farm-wide install: `sensorAppliesToField` (info-sensors.ts:117-126),
  `createInstalledSensor` (:129-153), `duplicateActiveSensor` (:171-182).
- Noise authority: `marketSensorMultiplier` (info-sensors.ts:242-247), `sensorNoiseMultiplier`
  (:185-202), consumed at info-advice.ts:543-567; reported at :772.
- Truth containment: immediate read `decisionUsable:false` (info-advice.ts:742), signal delivery
  (:302-343), sale cap (:333-336).
- NAV: `toSensorState` (info-records.ts:28-51), `sensorResidualCents` (info-sensors.ts:254-266),
  `sensorCapitalCents` (scoring.ts:231-239).
- Realism catalog membership: `src/farmbench/catalog/data/sensors/sensors.json`.

## What could not be verified

- Economic value of a 0.7 noise factor at 12000 cents - needs a fixed-seed run.
- Runtime report-day sale timing - needs a dispatcher probe.
- Any expiry/removal of installed sensors - no such code path exists (MT-01/MT-02).

## Queries used

`grep` for `marketSensorMultiplier`, `sensorResidualCents`, `duplicateActiveSensor`,
`createInstalledSensor`, `state.sensors`, `activeSensors|pruneExpiredSensors`,
`PUBLISHED_ADVICE_SOURCES|advisedLagDays|advisedVisitCostCents|adviceSubscriptionMultiplier`,
plus `read` of info-sensors.ts, info-advice.ts, info-economy.ts, scoring.ts and info-records.ts.
(`rg` unavailable; the repository `grep` tool was used.)

## Evidence-class summary

| Class | Use |
| --- | --- |
| source-verified | all matrix rows and findings |
| committed-artifact | none relied on |
| runtime-probed | none |
| historical | prompt caveat that `duplicateActiveSensor` has no live caller - contradicted by info-economy.ts:329-342 |
