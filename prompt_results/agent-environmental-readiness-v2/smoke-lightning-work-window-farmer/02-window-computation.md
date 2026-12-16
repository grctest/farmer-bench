# Stage 2 - Window computation

## What works (source-verified)

- `src/farmbench/engine/work-windows.ts#workWindowForDay(seed, yearIndex, day)`
  is a pure seeded computation on the isolated `weather.ops` stream:
  `smokeIndex = round(uniform(...) * 100)` and a `bernoulli` lightning draw, with
  `restartDelayHours: 2` on a lightning day. The coordinate is
  `rngPhaseCoordinate(yearIndex, 'work-window', 'day', String(day))`, so every day is stable and isolated from other domains.
- `assessWorkWindow` consolidates one verdict per day: spray/harvest/outdoor each with `status` (open/marginal/closed), `reasons`, a canonical `code`
  (`LIGHTNING_WINDOW`, `TRAFFICABILITY`, `SMOKE_RESTRICTED`, `OK`) and `enablingTool`
  (`manage_work_windows`, or `install_tile` for a trafficability block).
- A `wildfire_smoke` event raises the index to `WILDFIRE_SMOKE_WORK_INDEX` via
  `isEventActive`, so a real event can close the window.

## Gaps for an agent

- **The smoke index is a uniform random draw, not a smoke model.** It has no
  relationship to weather, wind, fire events (unless one is active) or season:
  a 45% closed rate every day of the year. Closures are effectively random
  rather than environmentally driven (Medium - the prompt's caveat).
- `assessWorkWindow` harvest uses the positional `trafficable` while spray uses
  `options.sprayTrafficable ?? true`; the public read passes only the former, so
  spray can read `OK` on an untrafficable field (Medium - the prompt's caveat,
  verified in `work-windows.ts` line 48).

## Fix

Derive smoke from drought/wildfire events, wind direction and season (or
at minimum gate it by drought regime probability), and pass the field's
trafficability into both spray and harvest calls at the tool boundary.
