# Verification — rain gauge

## Fixed evidence setup

- Seed **42**, current ruleset, opening scenario **"standard diversified farm"**, horizon **365 days**.
- Runtime behaviour **not re-probed**: no dispatcher probe, no `bun test`, no full check chain, no
  live model provider, no `lat` CLI.

## What was verified (source-verified)

- Catalog row: `rain_gauge`, kind `field_sensor`, 18,000¢, 80 acres, 1,825 days, noise 0.72
  (`info-sensors.ts:35-46`).
- `buy_sensor`/`get_sensors` are registered once, provider-visible, phase `*`, no availability
  predicate; forged id rejected; price from catalog (`info-economy.ts:269-447`).
- Field device requires an existing field before cash (`info-economy.ts:303-325`); install id is
  unique (`367-373`); `duplicateActiveSensor` is called (`330`) but only once per call.
- `toSensorState` maps `rain_gauge` to public kind `soil_moisture` (`info-records.ts:29-38`);
  `moistureNoiseMultiplier` accepts `soil_moisture` (`sensor-irrigation.ts:171-173`).
- `sensorKindsForFocus` puts `field_sensor` in pest/weed/stand and moisture (`info-sensors.ts:205-216`);
  the field pest advisory consumes the pest multiplier (`field-work.ts:826-842`).
- The gauge is not in `RECALIBRABLE_SENSOR_KINDS` (`sensor-irrigation.ts:229-233`), so it accrues no
  drift and receives no drift notice.
- `sensorResidualCents('soil_moisture')` returns the 18,000¢ rain-gauge cost (`info-sensors.ts:254-266`);
  NAV counts each active record once with a 0.5 haircut (`scoring.ts:234-240`, `609`, `811`).
- `state.sensors.active` is never cleared, so expiry is not durable (`info-records.ts:39-50`;
  `info-sensors.ts:156-169`).

## What could not be verified

- The economic return of sharper scouting over 365 days (requires a dispatcher run).
- Whether the gauge's moisture-advice contribution is intentional; the prompt notes call the scope
  mapping "resolved", while the stage-3 text says the gauge should not cover moisture. The source is
  unambiguous about the behaviour; intent is a documentation question (RG-10/RG-15).
- No disposal/sale path exists for sensors, so residual recovery was not tested.

## Queries / commands used

`rg` was unavailable; equivalent patterns were run with the grep tool and `grep -rn` in the repo:

- `createInstalledSensor|duplicateActiveSensor|sensorResidualCents|SENSOR_CATALOG|publishedSensorNoiseMultiplier|sensorAppliesToField|sensorNoiseMultiplier|sensorKindsForFocus|weatherSensorMultiplier|marketSensorMultiplier|scoutingSensorMultiplier|activeSensors`
- `sensorIrrigationAdvice|moistureNoiseMultiplier`
- `settleVariableIrrigation|withIrrigationSettlement|variableIrrigationZoneFactors`
- `state.sensors|active: false`

## Evidence-class summary

- source-verified: all stage traces and RG-10..RG-15.
- committed-artifact: prompt text for RG-15.
- runtime-probed: none.
- historical: none used for current status.

## Verdict recap

Overall **Partially functional**. Technical **Partially functional**; economic **Not demonstrated**
(18,000¢ purchase is carried at 9,000¢ under the forced-liquidation haircut, and scouting value is
unproven).

## Enhancement pass

Re-verified against current source (`info-sensors.ts`, `info-economy.ts`, `info-records.ts`,
`sensor-irrigation.ts`, `scoring.ts`):

- RG-10: `rain_gauge` maps to public kind `soil_moisture` (`info-records.ts:29-38`), which
  `moistureNoiseMultiplier` accepts (`sensor-irrigation.ts:171-173`); `sensorKindsForFocus('moisture')`
  also includes `field_sensor` (`info-sensors.ts:209-211`).
- RG-11: `active: true` is never cleared; `sensorCapitalCents` counts it (`scoring.ts:234-240`).
- RG-12: one duplicate guard then a `quantity`-sized loop (`info-economy.ts:329-374`);
  `moistureNoiseMultiplier` does not dedupe.
- RG-13: `coverageAcres` is copied (`info-sensors.ts:150`) but read by no multiplier.
- RG-14: handler aliases (`info-economy.ts:281`) absent from `TOOL_ARG_ALIASES`.
- RG-15: `duplicateActiveSensor` has a caller at `info-economy.ts:330`; the four named lat.md files
  are absent; the stage-3 "not moisture" statement contradicts source.

Could not be re-verified: the economic return of sharper scouting (needs a dispatcher run) and
whether the gauge's moisture-advice contribution is intentional (a documentation question).
Queries used (read/grep only): `rain_gauge`, `sensorKindsForFocus`, `moistureNoiseMultiplier`,
`toSensorState`, `sensorResidualCents`, `active: false`, `recalibrat`.

Evidence-class summary: source-verified - all six findings; committed-artifact - prompt text for
RG-15; runtime-probed - none; historical - none relied on.
