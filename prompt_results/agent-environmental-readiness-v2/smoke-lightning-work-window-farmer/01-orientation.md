# 01 — Orientation

## Scope

`get_field_status`, work-window reads; does the agent see today's smoke index,
lightning state, and the allowable tasks before acting?

## What the surface promises

`lat.md/weather.md` (Work windows) says the seeded smoke and lightning day flags
are cached in a default-enabled seam and exposed as a consolidated work-window
read, with `workWindowAlerts` feeding `buildObservation` and
`manage_work_windows` exposed from
`src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries`.
`lat.md/tool-domains.md` and `lat.md/tool-catalog.md` describe the observe group
as phase `*` so the agent can ground itself before acting.

## Source verification (`source-verified`)

- `src/farmbench/engine/work-windows.ts#assessWorkWindow` returns
  `{ spray, harvest, outdoor }` each with `status` (`open` / `marginal` /
  `closed`), `reasons`, `code` (`OK` / `SMOKE_RESTRICTED` /
  `LIGHTNING_WINDOW` / `TRAFFICABILITY`) and an `enablingTool`.
- `src/farmbench/engine/observe-views.ts` `projectWeatherView` publishes
  `weather.workWindow`, plus `weather.smokeIndex`, `weather.smokeRestrictIndex`
  and `weather.lightningWindow` when the seam exists, and a three-day
  `weather.workWindowForecast` when a seed is published.
- `src/farmbench/engine/observe-views.ts` spreads `workWindowAlerts(state)` into
  the observation `alerts` list.
- `src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries` exposes
  `manage_work_windows` (`action: enable | read`, optional `fieldId`), returning
  the three verdicts and alert ids.
- `src/farmbench/tools/registry/observability.ts` `get_spray_stop_status` and
  `get_field_microclimate` also publish field-scoped window verdicts.

## Runtime probe (`runtime-probed`)

Seed `1`, fresh session, day 1 morning:

- `extendedSystems.workWindow` is `undefined` at session start.
- `manage_work_windows action=read` → `{ spray: open, harvest: open, outdoor: open }`.
- `get_observation` → `weather.workWindow` all `open`, no `smokeIndex`, no
  `lightningWindow`, empty alerts; `workWindowForecast` has 3 rows.
- After `manage_work_windows action=enable` the seam holds day 1
  `{smokeIndex: 42, lightningWindow: false}` and the read flips to `marginal`
  with `reasons: ["smoke:42"]`.
- After any `end_phase` the `climate` tick (`src/farmbench/engine/weather.ts`
  `createClimateSystem`, `enableWorkWindows(next, seed)`) fills the seam again.
- Seeded closed day 3 (`smokeIndex 58`): `get_observation` shows
  `weather.smokeIndex: 58`, `weather.workWindow` all `closed` with
  `code: SMOKE_RESTRICTED`, and alert `workwindow:smoke`
  (`enablingTool: manage_work_windows`).
- Seeded lightning day 145: `weather.lightningWindow: true` and alert
  `workwindow:lightning`.
- `get_field_status` returns field rows with no `workWindow`/`smoke` key.
- Seed `2`: true day-1 flags are `smokeIndex: 97` (closed), yet the fresh
  session read and observation report `open` until the first phase tick.

## What works

- The consolidated verdict reaches the agent in one observation (`weather.workWindow`)
  and in one tool call (`manage_work_windows`).
- Smoke index and lightning boolean are both visible when the seam is live; alert
  objects carry `severity`, `message` and `enablingTool`.
- `manage_work_windows` accepts `fieldId` and supplies field trafficability to the
  assessment.

## What is broken or missing

1. **No seam before the first phase tick (Medium).** On day-1 morning the seam is
   absent, so `get_observation`, `manage_work_windows` and `get_spray_stop_status`
   all report `open` regardless of the seed. `lat.md/weather.md` describes the
   seam as default-enabled, but `createRun`/`buildStartingState` never seeds it;
   only the first `climate` tick does. Seed 2 would spray a day whose true
   `smokeIndex` is 97.
2. **`get_field_status` omits the window (Low).** The primary per-field read has no
   `workWindow`, `smokeIndex` or `sprayStop` block, forcing a second tool call.
3. **`manage_work_windows` read omits `restartDelayHours` and the threshold (Low).**
   A lightning `restartDelayHours: 2` is only disclosed in a rejection payload.
4. **Lightning probability is not exposed (Low).** Only the boolean
   `lightningWindow` and `restartDelayHours` reach the agent; the seeded
   probability band used by `workWindowForDay` is internal.
5. **`get_spray_stop_status` disagrees with `spray_field` on trafficability
   (High).** See [findings-and-fixes.md](findings-and-fixes.md) F3: the public
   spray read is `open` on an untrafficable field while `spray_field` refuses
   with `TRAFFICABILITY`.

## How to fix it

- Seed the seam at run creation: call `enableWorkWindows(state, seed)` in
  `src/farmbench/engine/facade.ts#createRun` or `src/farmbench/engine/scenario.ts#buildStartingState`.
  Alternatively, in `projectWeatherView` and the `manage_work_windows` read, fall
  back to `workWindowForDay(seed, clock.yearIndex, clock.day)` when the seam is
  absent and a seed exists.
- Add a compact `workWindow` block to the `getFieldStatus` row (or reuse
  `get_spray_stop_status`'s shape) so one read grounds the agent.
- Include `smokeRestrictIndex`, `restartDelayHours` and the marginal threshold in
  the `manage_work_windows` read payload.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **partially working** (surface exists; day-1 seam and
  `get_field_status` gaps)

