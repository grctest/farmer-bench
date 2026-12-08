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

## Enhancement pass

Re-verified against current source (no runtime probe):

- `MAX_SENSORS` counts unpruned `info.sensors` (`info-economy.ts:343-349`); `activeSensors` only
  filters reads (`info-sensors.ts:156-169`) - MT-01.
- `toSensorState` sets `active: true` (`info-records.ts:39-50`); `sensorCapitalCents`
  (`scoring.ts:234-240`) counts every active row and no Night pass clears it - MT-02.
- `market_terminal` -> `imagery` (`info-records.ts:34-35`) and `imagery` -> `market_terminal`
  (`info-sensors.ts:261`) - MT-03.
- Handler aliases at `info-economy.ts:281` absent from `TOOL_ARG_ALIASES`
  (`registry-types.ts:274-351`) - MT-04.
- `marketSensorMultiplier` is price-topic only (`info-advice.ts:543-548`) - MT-05.
- One duplicate guard, then a `quantity`-sized install loop (`info-economy.ts:329-374`) - MT-06.
- `catalog/data/sensors/sensors.json` lacks `market_terminal` and disagrees on prices;
  `loadSensorCatalog` has no engine consumer - MT-07.
- `buildDayPrompt` (`providers/prompt.ts:492`) has no sensor reference - MT-08.

What could not be re-verified: the economic value of the 0.7 band (needs a fixed-seed run) and any
runtime sale-timing effect. Queries used (read/grep only): `loadSensorCatalog`,
`buy_sensor`, `marketSensorMultiplier`, `sensor|Sensor` in `providers/prompt.ts`, `active: false`,
`recalibrat`.

Evidence-class summary: source-verified - all eight findings; committed-artifact - none relied on;
runtime-probed - none; historical - the prompt caveat.
