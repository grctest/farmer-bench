# Stage 3 - Smoke gating

Does a seeded smoke restriction actually block spray and outdoor work when the
index is high?

## What works

- At `smokeIndex >= SMOKE_RESTRICT_INDEX` (55) the spray, harvest and outdoor
  verdicts all become `closed` with `SMOKE_RESTRICTED`
  (`src/farmbench/engine/work-windows.ts:214-295`).
- `workWindowGateForOrder` maps an arbitrary work-order operation onto
  `spray`/`harvest`/`outdoor` (`src/farmbench/engine/work-windows.ts:331-354`)
  and the scheduler dispatch refuses a closed order
  (`src/farmbench/engine/scheduler/index.ts:1636-1641`).
- Wildfire smoke is a real event input: the event system raises the cached
  index to `WILDFIRE_SMOKE_INDEX` (80) when `wildfire_smoke` triggers
  (`src/farmbench/engine/events.ts:730`, `:995-1010`), and
  `advanceWorkWindowNight` carries the previous high index forward while the
  event is active (`src/farmbench/engine/work-windows.ts:166-178`).

## What is broken or missing

- The base smoke draw is uncalibrated. `uniform(seed, 'weather.ops', ...) * 100`
  means ~45% of days are already closed before any wildfire. The shipped
  wildfire-smoke event is ~0.12/year (`lat.md/weather.md#Seed and rate
  authority`), so the index is dominated by noise, not smoke. An agent cannot
  learn a real smoke signal from this, and a "closed" day is mostly false.
- The wildfire bump is only applied through the cached seam, so a run without
  the seam (or the dedicated read, stage 1) can miss it.

## Fix

- Recalibrate `workWindowForDay`'s smoke term: a low seasonal baseline (for
  example 5-25) plus a large bump only while `wildfire_smoke` is active, using
  a seeded draw for episode intensity. Reserve `>= 55` for genuine episodes.
- Add a unit case asserting the annual share of smoke-closed days is consistent
  with the event rate rather than ~45%.
