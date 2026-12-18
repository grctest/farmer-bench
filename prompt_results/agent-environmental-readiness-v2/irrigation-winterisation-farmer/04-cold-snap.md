# Stage 4 - Cold snap

Question: does a freeze burst an un-winterised system?

## What works

- **source-verified** `burstPipeOutcome` (`src/farmbench/engine/water-rights.ts:1093-1112`) is a
  pure, deterministic function: it returns `failed: false` unless `!winterised && overdue &&
  coldSnap`, and a failure carries `BURST_PIPE_REPAIR_COST_CENTS` and
  `burstUntilDay = absoluteDay(yearIndex, day) + BURST_REPAIR_WINDOW_DAYS` (21). There is no RNG
  draw, so the same state and clock always burst - the prompt's "deterministic, not seeded" is
  accurate.
- **source-verified** the cold trigger is field-local: `agronomy-field-weather.ts:270-276`
  passes `coldSnap: frost || localWeather.tMinC < 0`, where `frost` is the active frost event
  (`src/farmbench/engine/agronomy.ts:1281-1283`) and `localWeather` is `weatherForField(...)`
  (`agronomy-field-weather.ts:133-141`). It runs only at Night (`250-251`) and only for fields
  passing `hasIrrigationSystem` (`252-258`).
- **source-verified** the frost event is a real catalog event
  (`src/farmbench/catalog/data/events/events.json:14-21`, annual probability 0.18), but the
  temperature term is the more reliable trigger because Ames-normal November/December minima are
  below zero (`src/farmbench/engine/weather.ts:240-257`).
- **source-verified** a failure appends a `BurstRepairRecord`, a once-per-field-year `BURST_PIPE`
  notice (`agronomy-field-weather.ts:277-298`), and `agronomy.ts:2180-2193` stamps
  `burstUntilDay` + `burstCostPosted` on the field.

## Gaps

- **F3 (Medium, still present):** `overdue` is required, so an early hard freeze never bursts
  (see 02-deadline.md).
- The notice does not state the 65,000c cost or the repair deadline; the agent must call
  `get_winterisation_status` or `get_water_status` to learn them (see F4).
- The burst is capped at one per field-year by the notice id, so a field repaired mid-season
  cannot burst again that year even if left unwinterised for a second freeze. That is a
  deliberate bound but is not stated in the tool description.

## Fix

- Allow a hard freeze to burst regardless of the calendar day (F3).
- Include `repairCostCents` and `burstUntilDay` in the `BURST_PIPE` notice, and state the
  once-per-field-year cap in the tool description.
