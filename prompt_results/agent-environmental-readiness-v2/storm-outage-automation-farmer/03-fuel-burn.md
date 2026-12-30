# Fuel burn

## Scope

`advancePowerNight`, `powerAvailable`; does the generator burn fuel nightly and actually keep power on?

## What works

- `powerAvailable` (`src/farmbench/engine/power-system.ts`) returns true for a live grid or a usable
  automatic-transfer generator whose `generatorKw` covers `installedAutomationLoadKw`, and false when
  the grid is down and no usable generator covers load. `generatorUsable` requires
  `autoTransfer`, `generatorKw > 0`, `generatorFuelL > 0` and a healthy infrastructure generator or
  transfer switch.
- `runNightAutomations` calls `advancePowerNight` at the end of each Night. It burns
  `generatorNightFuelLitres(generatorKw, fuelL)` (`max(1, ceil(min(burn, fuelL)))`, burn =
  `max(1, round(kw * 0.05 * 100)/100)`; a 20 kW unit burns 1 L/night), debits `utilities` and credits
  `cash` at `fuelDeliveryCostCents(litres)` (120c/L diesel + 15c/L delivery = 135c/L), decrements
  `outageDaysRemaining`, and emits `OUTAGE_FUEL_EXHAUSTED` (enabling tool `refuel_generator`) when the
  reserve empties while the outage continues.
- `get_power_status` publishes `lowReserveAlert` (below 2 nights) and
  `generatorReserveHoursForState`; `refuel_generator` refills from yard diesel and republishes the
  availability bucket. `buy_automation kind=generator_auto_transfer` installs 20 kW and 200 L
  (`AUTOMATION_ASSET_PROFILES`), while `buy_infrastructure_asset kind=generator` registers a separate
  `GENERATOR_REGISTRATION_KW`/`GENERATOR_REGISTRATION_FUEL_L` source.
- Runtime probe (seed 1): after buying the generator, `get_power_status` returned `available: true`,
  `generatorKw: 20`, `generatorFuelL: 200`, `autoTransfer: true`. Two carried outage nights moved fuel
  200 → 198 with `outageFuelUsedL: 2` and `outageFuelCostCents: 270` (`runtime-probed`).

## What is broken or missing for an AI agent

- **Installing a generator mid-outage resets the running outage receipt counters (Medium F-05).**
  `installGenerator` builds a fresh `PowerState` and omits `outageNights`, `outageFuelUsedL`,
  `outageFuelCostCents` and `lastOutage`, so the probe's 3-day outage ended with
  `lastOutage.nights: 2` after the generator was bought on day 2. `creditPowerExportMeter` has the
  same omission. (`runtime-probed` + `source-verified`)
- Fuel burn is fixed to generator capacity (`generatorBurnForNight(generatorKw)`) and does not scale
  with actual `installedAutomationLoadKw`; a 20 kW backup burns 1 L/night even with zero installed
  load. Documented, but it makes standby cost independent of the storm-continuity benefit. (Low F-10)
- `refuel_generator` requires an explicit `litres`; calling without it returns
  `VALIDATION_ERROR {field: "litres"}` rather than quoting a sensible fill. Minor usability issue.

## Fix

- In `src/farmbench/engine/power-system.ts#installGenerator` and `#creditPowerExportMeter`, start the
  new power object from `...prior` and override only the fields being changed, preserving the outage
  receipt counters.
- Optionally scale burn by `Math.max(1, installedAutomationLoadKw(state))` or publish standby burn
  explicitly in the tool description.
