# Work windows and field-work gating

Design sources: `lat.md/weather.md` (`Work windows`, `Daily weather`),
`lat.md/crops.md` (`Crop development`), `lat.md/runner-scripts.md`
(`Scripted runs and runners`).

Source: `src/farmbench/engine/work-windows.ts`,
`src/farmbench/tools/registry/work-windows.ts`,
`src/farmbench/tools/work-window-gates.ts`,
`src/farmbench/tools/registry/field-work.ts`,
`src/farmbench/engine/scheduler/index.ts`,
`src/farmbench/engine/soil.ts#isTrafficable`.

## What exists

- `workWindowForDay(seed, yearIndex, day)` (`work-windows.ts:104`) draws a
  0–100 smoke index and a lightning flag on the isolated `weather.ops` stream
  keyed by `day` and a phase-coordinate; lightning probability is
  `LIGHTNING_BASE_PROBABILITY = 0.06`, doubled for days 120–260 and x0.4
  otherwise; a lightning day adds `restartDelayHours: 2`.
- `enableWorkWindows(state, seed)` seeds the optional `extendedSystems.workWindow`
  seam with the current day.
- `advanceWorkWindowNight(state, clock, seed, options)` caches the *upcoming*
  day (day+1, rolling to next year) and, when `wildfire_smoke` is active on the
  completed tick, raises the cached smoke index to `max(today, previous)`.
- `assessWorkWindow(state, trafficable, options)` returns `spray`, `harvest`
  and `outdoor` assessments, each `{status: open|marginal|closed, reasons,
  code, enablingTool}`. Codes: `LIGHTNING_WINDOW`, `TRAFFICABILITY`,
  `SMOKE_RESTRICTED`, `OK`. Smoke closes at `SMOKE_RESTRICT_INDEX = 55` and is
  marginal from 35.
- `workWindowGate` / `workWindowGateForOrder` return the gate data for
  work-order owners; `workWindowBlock` (`tools/work-window-gates.ts`) turns a
  closed window into `PRECONDITION_FAILED` with `data.code =
  WORK_WINDOW_CLOSED`, the reason code, day and `restartDelayHours`.
- `field-work.ts` calls `workWindowBlock` before `spray` (line 363) and
  `harvest` (line 692); the scheduler applies `workWindowGateForDispatch`
  for order execution (`scheduler/index.ts:605`).
- `workWindowAlerts(state)` produces `workwindow:smoke` /
  `workwindow:lightning` alerts, fed into `buildObservation` through
  `observe-views.ts` (line 7630). `get_incident_status` and `manage_work_windows`
  also surface them.

## Runtime probe (seed 1)

| Check | Result |
|---|---|
| `workWindowForDay('1', 0, 180)` twice | deterministic: `{smokeIndex: 90, lightningWindow: false, restartDelayHours: 0}` |
| `assessWorkWindow(state, trafficable=false)` with cached smoke 77 | spray: closed `SMOKE_RESTRICTED`; harvest/outdoor: closed `TRAFFICABILITY` |
| cached smoke 80, trafficable true | all three: closed `SMOKE_RESTRICTED` |
| cached lightning true | all three: closed `LIGHTNING_WINDOW` (restart 2h) |

## Notes / gaps

- A smoke index of 90 on day 180 in seed 1 (and 77 on the day the window was
  enabled) means fog/smoke can close all field work for a day even when no
  wildfire event is active. This is consistent with the documentation (seeded
  draw) but is a significant per-day work blocker for a crisis season.
- `advanceWorkWindowNight` only runs if the seam exists; runs that never call
  `manage_work_windows action=enable` keep neutral reads
  (`extendedSystems.workWindow` absent → open windows). The prompt's extreme
  farmer should call `manage_work_windows` with `{action: 'enable'}` early.
- No closed-window refusal was found in a direct `field-work` tool call in
  this pass; the code path is verified by source inspection
  (`workWindowBlock`) and the existing `work-windows.test.ts` covers the
  gate helper (`work-window tool is reachable`, passing).
