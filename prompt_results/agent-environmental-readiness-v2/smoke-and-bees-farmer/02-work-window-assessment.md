# Stage 2 - Work-window assessment

## What works (source-verified)

- `workWindowForDay` derives a smoke index 0-100, a lightning flag and a restart
  delay from the isolated `weather.ops` stream
  (`src/farmbench/engine/work-windows.ts` lines 94-121).
- `assessWorkWindow` closes spray/harvest/outdoor at `SMOKE_RESTRICT_INDEX`
  (55), marks 35-54 marginal, emits canonical codes (`SMOKE_RESTRICTED`,
  `LIGHTNING_WINDOW`, `TRAFFICABILITY`, `OK`) and names an enabling tool
  (`work-windows.ts` lines 189-297).
- The index is cached for the upcoming day by the Night pass
  (`advanceWorkWindowNight`, lines 148-186) and read by work-order gates
  (`scheduler/index.ts` lines 598-610; `field-work.ts` lines 187-219) and the
  labour status (`workforce.ts` lines 1299-1307).
- An active `wildfire_smoke` event raises the index to 80 in the cache, in
  `assessWorkWindow` when callers pass events, and in the scheduler
  (`events.ts` lines 738, 1003-1018; `scheduler/index.ts` lines 570-584).

## Gaps for an agent

- **The smoke index is not a smoke model.** `workWindowForDay` draws
  `uniform(seed, 'weather.ops', day, coordinate, 0)` and rounds it
  (`work-windows.ts` line 105). No weather, wind, drought, season or fire input
  feeds it; only an active event overrides. With the 55 threshold, 45% of days
  close outdoor work at random, so the agent can neither learn nor plan around
  smoke. `lat.md/weather.md` line 82 documents the draw, so this is a known
  design limit rather than a wiring bug - but the prompt's post-remediation note
  that "climate-enabled work windows" are resolved does not hold: the climate
  system only *enables* the seam (`weather.ts` lines 1342-1347), it does not
  shape the smoke index.
- **No multi-day smoke outlook.** Only one upcoming day is cached, and
  `get_weather_forecast` publishes temperature, precipitation, et0, solar and
  wind - never smoke (`observe.ts` lines 500-621). The agent learns about smoke
  when it arrives.
- **The marginal band is silent.** `workWindowAlerts` alerts only at 55
  (`work-windows.ts` lines 390-398) although bee forage is already reduced from
  35 (`apiary-quality.ts` line 43).
- **Three copies of the wildfire index.** `WILDFIRE_SMOKE_INDEX = 80`
  (`events.ts` line 738), a private `WILDFIRE_SMOKE_WORK_INDEX = 80`
  (`work-windows.ts` line 20) and a literal `80` in the apiary tick
  (`bees.ts` lines 1122-1126) can drift independently.
- `manage_work_windows read` exposes the raw index only through `reasons`
  (`smoke:<n>` at 35+), not as a field (`registry/work-windows.ts` lines 42-59).

## Verdict

**Functional but unmodelled and unforecastable.** Smoke does flag restricted
days and gates field work orders; it is a random draw with no outlook and no
apiary-specific verdict.
