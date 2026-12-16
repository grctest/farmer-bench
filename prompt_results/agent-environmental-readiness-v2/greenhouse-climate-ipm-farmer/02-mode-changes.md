# Stage 2 — Mode changes

Question: do opt-in and mode changes mutate state and charge `CLIMATE_ENERGY_CENTS` on the shared Night pass, including owner-only farms?

## What works

- **source-verified** `enableGreenhouseClimate` (`greenhouse-climate.ts:103`) and
  `setGreenhouseClimate` (`:159`) patch the field's `greenhouseClimate` seam with a validated mode
  (`vent|heat|closed`), setpoint and bounded target humidity.
- **source-verified** `advanceGreenhouseNight` (`:378`) charges
  `CLIMATE_ENERGY_CENTS[mode] × greenhouseEnergyFactorForDay(...)` through
  `chargeGreenhouseEnergy`, posting `utilities`/`cash`.
- **source-verified** the Night pass runs from the shared labor-system Night helper (lat.md
  `machinery-labor#Labor`: the greenhouse pass runs on both hired-crew and owner-only farms),
  so an owner-only farm still advances.

## Gaps

- **source-verified** `chargeGreenhouseEnergy` returns the state unchanged when
  `finance.cashCents < energyCents`: the climate still changes (humidity, degree-hours) but
  the energy is free. That is the prompt's "[Medium] energy fails open when cash is short".
- Mode changes are not rate-limited; switching modes every phase is free apart from the Night charge.

## Fix

- Charge what cash allows and accrue the remainder to `accounts_payable` (the `payOrAccrue`
  pattern), or skip the climate advance when the energy cannot be paid.
