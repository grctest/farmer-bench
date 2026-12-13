# Stage 2 - Freezing detection

Question: is the cold season actually detected and signalled in time?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **One predicate with a weather authority and a calendar prior.** `isFreezingSeason(day, temperatureC)` (`src/farmbench/engine/machinery.ts:1589-1596`) returns `temperatureC < FROZEN_WORK_TEMPERATURE_C` (2 C) when a finite reading is supplied, otherwise the planning band `day <= 45 || day >= 330`. `daysUntilFreezingSeason` gives the countdown (`:1598-1602`).
- **It is signalled.** `get_machinery_status` reports `freezing` and `freezingBasis`, and the observation publishes the same via the machinery alert block; `lat.md/machinery-labor.md` documents the freezing band.
- **The cold-soak and fuel notices use the same predicate** with the day's mean of `tMinC`/`tMaxC` (`machinery-system.ts:2291-2310,2606-2620`).
- **A hard work gate exists.** The capability gate refuses a work order with `COLD_START_REFUSED` when a fuelled machine has summer diesel and the season is freezing (`src/farmbench/engine/scheduler/machine-capability.ts:262-291`).

## What is broken or missing

1. **Different callers pass different temperatures.** The activation gate uses the field's soil temperature when present and falls back to the calendar (`machine-capability.ts:262-270`); the Night wear pass uses `workWeatherContext(...).temperatureC` (air); the cold-soak pass uses `(tMinC + tMaxC) / 2`. On the same day a warm-air/frozen-soil case can be refused at activation while the Night pass sees no freeze, or vice versa (CS-04).
2. **The calendar prior and the temperature authority are discontinuous.** Day 46 with a 2 C reading is not freezing, day 45 with a missing reading is; the switch has no hysteresis or band.
3. **No early warning before the freeze.** Nothing warns on the 7-day forecast (the weather forecast has temperature bands but no machinery-specific advisory), so winter-grade refuel and lay-up must be initiated from the calendar readout.

## Fixes

- Use one temperature authority (field soil temperature for field work, air temperature for cold-soak) and publish both with their basis in the status row, documenting which gate uses which.
- Add a forecast-based advisory at `daysUntilFreezingSeason(...) <= 7` naming `refuel` (winter grade) and `lay_up_machine`.
- Keep the calendar band as a documented prior only when the weather seam is absent, and state that in the alert text.
