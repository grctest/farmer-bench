# Verification — farm weather station

## Fixed evidence setup

- Seed **42**, current ruleset, opening scenario **"standard diversified farm"**, horizon **365 days**.
- Runtime behaviour **not re-probed**: no dispatcher probe, no `bun test`, no full check chain, no
  live model provider, no `lat` CLI.

## What was verified (source-verified)

- Catalog row: `farm_weather_station`, kind `weather_station`, 65,000¢, `coverageAcres: null`,
  3,650 days, noise 0.5 (`info-sensors.ts:71-82`).
- `buy_sensor`/`get_sensors` are registered once, provider-visible, phase `*`, no availability
  predicate; forged id is rejected; price comes from the catalog (`info-economy.ts:269-447`).
- Farm-wide install works with no field id (`info-economy.ts:303-313`; `info-sensors.ts:122`).
- A supplied `field_id` is stored on the farm-wide device (`info-economy.ts:328`, `371`) and makes
  `weatherSensorMultiplier` skip it (`info-sensors.ts:195`, `234-239`).
- `duplicateActiveSensor` is called for farm-wide devices (`info-economy.ts:330`) but only once per
  call before `quantity` units are created (`295-374`).
- The published 0.5 band reaches forecasts (`observe.ts:536`), paid weather advice
  (`info-advice.ts:543-548`) and imagery (`imagery.ts:171-176`), and never derives from the hidden
  weather draw.
- Drift is accrued Night (`machinery-system.ts:685`) but neither multiplier reads `drift`/`accuracy`
  (`info-sensors.ts:199`; `sensor-irrigation.ts:187-189`).
- `recalibrate_sensor` has no registry entry; `sensorRecalibrationAction` has no caller.
- NAV counts each active `state.sensors` record at catalog cost with a 0.5 haircut
  (`scoring.ts:234-240`, `609`, `811`); expiry is not reflected in `state.sensors.active`.

## What could not be verified

- The economic return of tighter forecasts over 365 days (requires a dispatcher run).
- Whether a forecast-band improvement changes any realized outcome materially; source proves the
  band changes, not the outcome.
- Double-completion or disposal behaviour; there is no sensor sale/disposal path in source.

## Queries / commands used

`rg` was unavailable; equivalent patterns were run with the grep tool and `grep -rn` in the repo:

- `createInstalledSensor|duplicateActiveSensor|sensorResidualCents|SENSOR_CATALOG|publishedSensorNoiseMultiplier|sensorAppliesToField|sensorNoiseMultiplier|sensorKindsForFocus|weatherSensorMultiplier|marketSensorMultiplier|scoutingSensorMultiplier|activeSensors`
- `advanceSensorDriftNight|recalibrate_sensor|sensorCapitalCents|recalibrateSensor`
- `sensorRecalibrationAction|advanceSensorDriftNight`
- `state.sensors|active: false`

## Evidence-class summary

- source-verified: all stage traces and WST-10..WST-16.
- committed-artifact: prompt text for WST-16.
- runtime-probed: none.
- historical: none used for current status.

## Verdict recap

Overall **Partially functional**. Technical **Partially functional**; economic **Not demonstrated**
(65,000¢ purchase is carried at 32,500¢ under the forced-liquidation haircut, and forecast value is
unproven).
