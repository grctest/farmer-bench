# Stage 5 - Night advance

## What works (source-verified)

- `src/farmbench/engine/work-windows.ts#advanceWorkWindowNight` caches the *upcoming* day (day+1, rolling into the next year) at Night, because the clock advances before systems run and morning reads must see the day about to be worked
  (`lat.md/weather.md#Work windows`).
- The seam is an optional `extendedSystems` record that is canonically omitted when absent, so an absent seam gives neutral reads rather than a crash; `enableWorkWindows` seeds it with the session seed (or `'farmbench'`).
- Alerts are refreshed from the cached day (`workWindowAlerts`), and the labour status reads the same cache rather than re-deriving weather.

## Gaps for an agent

- The cache is a single day; there is no bounded history, so the agent cannot see that yesterday was closed or that a closure is recurring (Low).
- `enableWorkWindows` defaults to the literal `'farmbench'` seed if a caller forgets the run seed, which would desynchronize the cached day from `workWindowForDay(seed, ...)`; the session path passes the seed, but the default is a silent trap (Low).

## Verdict

**Functional**: the window advances and alerts track the season.
