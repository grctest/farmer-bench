# Verification — soil-moisture probe

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current** (no override)
- Opening scenario: **"standard diversified farm"**
- Horizon: **365 days**
- Runtime behaviour: **not re-probed**. No dispatcher probe was run; no `bun test`, no full check
  chain, no live model provider, no `lat` CLI.

## What was verified (source-verified)

- `SENSOR_CATALOG` row: id `soil_moisture_probe`, kind `soil_probe`, 24,000¢, 60 acres, 1,460 days,
  noise 0.62 (`info-sensors.ts:47-58`).
- `buy_sensor` and `get_sensors` are registered once, provider-visible, phase `*`, no availability
  predicate; forged id returns `UNKNOWN_ID`; price comes from the catalog (`info-economy.ts:269-447`).
- Field requirement and field-existence checks precede cash (`info-economy.ts:303-325`).
- `duplicateActiveSensor` **is** called (`info-economy.ts:330`) and rejects an existing active
  sensor/field pair, but only once per call, before `quantity` units are created.
- Advice uses the published multiplier, not the hidden moisture draw
  (`sensor-irrigation.ts:187-212`); drift/accuracy are ignored because the published branch wins.
- `advanceSensorDriftNight` is called from the Night pass (`machinery-system.ts:685`); its notice
  names `recalibrate_sensor`, which has no registry entry; `sensorRecalibrationAction` has no caller.
- `schedule_irrigation` reaches a real gated work order (`crop-animal-expansion.ts:293-347`;
  `field-work-irrigation-gates.ts:32-143`; `water-rights.ts:640-771`).
- Completion settles per zone, charges the right, posts electricity once
  (`water-rights.ts:1749-1946`; `variable-irrigation.ts:100-132`).
- NAV counts each active `state.sensors` record once at catalog cost with a 0.5 haircut
  (`scoring.ts:234-240`, `609`, `811`); `active` is never set false, so expiry is not durable.

## What could not be verified

- Whether the probe's noise reduction produces a positive economic return over 365 days. This needs a
  fixed-seed dispatcher run, which was not authorized.
- Whether the 0.62 band actually changes harvested yield materially; source shows it changes the
  advised millimetres, not the realized yield.
- Double-completion of `applyIrrigateCompletion`: no explicit once-only guard exists inside the
  function, but no reachable double-completion path was proven from source, so it is not filed as a
  finding.

## Queries / commands used

`rg` was not installed in the environment; the same patterns were run with the grep tool and
`grep -rn` inside `/workspace/farmer-bench`:

- `createInstalledSensor|duplicateActiveSensor|sensorResidualCents|SENSOR_CATALOG|publishedSensorNoiseMultiplier|sensorAppliesToField|sensorNoiseMultiplier|sensorKindsForFocus|weatherSensorMultiplier|marketSensorMultiplier|scoutingSensorMultiplier|activeSensors`
- `sensorIrrigationAdvice|moistureNoiseMultiplier`
- `settleVariableIrrigation|withIrrigationSettlement|variableIrrigationZoneFactors`
- `advanceSensorDriftNight|recalibrate_sensor|sensorCapitalCents|recalibrateSensor`
- `sensorRecalibrationAction|advanceSensorDriftNight`
- `state.sensors|active: false`

## Evidence-class summary

- source-verified: all stage traces and findings SMP-01..SMP-07.
- committed-artifact: prompt text for SMP-07.
- runtime-probed: none.
- historical: none used to establish current status.

## Verdict recap

Overall **Partially functional**. Technical support **Partially functional**; economic result
**Not demonstrated** (purchase is NAV-negative by half cost at the forced-liquidation haircut and the
production benefit is unproven).
