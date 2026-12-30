# 02 — Work-window assessment

## Scope

`workWindowForDay`, `assessWorkWindow`, `SMOKE_RESTRICT_INDEX`; does smoke
actually flag a day as restricted, and who consumes the verdict?

## What the design says

- `lat.md/weather.md#Work windows` — flags are derived from the isolated
  `weather.ops` stream and cached by the Night pass; `assessWorkWindow`
  combines smoke, lightning and trafficability; smoke is closed at
  `SMOKE_RESTRICT_INDEX` (55), marginal from 35; codes are `SMOKE_RESTRICTED`,
  `LIGHTNING_WINDOW`, `TRAFFICABILITY`, `OK`.
- `lat.md/scheduler.md` — resume conditions include `smoke_index_max`; the
  scheduler holds work orders on smoke/lightning/trafficability.

## What the code does (source-verified)

- `src/farmbench/engine/work-windows.ts#workWindowForDay(seed, yearIndex, day)`
  draws `smoke = uniform(seed, 'weather.ops', day, coordinate, 0)` and returns
  `smokeIndex = round(smoke * 100)` plus a lightning flag. The draw is uniform
  over 0–100, so roughly half of all days land above 55.
- `src/farmbench/engine/work-windows.ts#SMOKE_RESTRICT_INDEX` is 55;
  `assessWorkWindow` maps smoke ≥55 to `closed` / `SMOKE_RESTRICTED`, 35–54 to
  `marginal`, and <35 to `open`. Every verdict carries an `enablingTool`
  (`manage_work_windows`, or `install_tile` for trafficability).
- Consumers found by `rg`:
  - `src/farmbench/tools/work-window-gates.ts#workWindowBlock` (field spray and
    harvest tools, contractor hire) passes `activeEvents: state.events` and
    `completedTick`.
  - `src/farmbench/engine/scheduler/index.ts` dispatch and work-order gates,
    plus `observedWorkWindowFor` which overlays `WILDFIRE_SMOKE_INDEX` (80)
    when a `wildfire_smoke` event is active.
  - `src/farmbench/tools/registry-work-orders.ts` work-order creation.
  - `src/farmbench/engine/workforce.ts` labour status.
  - `src/farmbench/engine/observe-views.ts#projectWeatherView` (observation)
    and `src/farmbench/tools/registry/work-windows.ts` (`manage_work_windows`).
  - `src/farmbench/engine/bees.ts#createApiarySystem` and
    `src/farmbench/engine/apiary-quality.ts#forageReadoutFor` read the cached
    `smokeIndex` directly.
- Two read paths call `assessWorkWindow` **without** `activeEvents`:
  `projectWeatherView` (`observe-views.ts:3231`) and the
  `manage_work_windows action=read` handler (`tools/registry/work-windows.ts`).
  They see only the cached seam, not an active wildfire overlay.
- `advanceWorkWindowNight` (`work-windows.ts`) caches the *upcoming* day and,
  when a `wildfire_smoke` event is active at `completedTick`, carries the
  previous day's smoke (`Math.max(today.smokeIndex, previous.smokeIndex)`) —
  not `WILDFIRE_SMOKE_INDEX` (80).

## Runtime probe (seed `1`)

- `workWindowForDay('1', 0, day)` for day 1–365: **182 restricted** (≥55),
  **69 marginal** (35–54), mean 52.1, min 0, max 100, 24 lightning days.
  Sample: day 1 `42`, day 37 `100`, day 73 `27`, day 145 `17`, day 217 `92`.
- `assessWorkWindow` with cached smoke 80 returns `closed` /
  `SMOKE_RESTRICTED` for spray, harvest and outdoor; with smoke 42 it returns
  `marginal` / `OK` with reason `smoke:42`.
- With an armed `wildfire_smoke` event active on day 2, `get_observation`
  reported `smokeIndex: 1` and `workWindow.spray.status: 'open'` while
  `state.events` contained the active smoke event (see stage 05).

## Findings

### W-01 [Medium] Wildfire-smoke events do not reliably flag the day restricted

`createEventSystem` only raises the cached seam to `WILDFIRE_SMOKE_INDEX` on
the tick a *naturally rolled* event triggers (`events.ts:1003-1033`). Events
armed through `arm_disaster_campaign` never take that path, and the Night
carry in `advanceWorkWindowNight` only propagates `previous.smokeIndex` rather
than 80. Runtime probe: an armed event was active on day 2 while the cached
smoke index stayed at 1 and all three work windows read `open`.

**Fix:** in `src/farmbench/engine/work-windows.ts#advanceWorkWindowNight`,
replace the `Math.max(today.smokeIndex, previous.smokeIndex)` branch with
`Math.max(today.smokeIndex, WILDFIRE_SMOKE_WORK_INDEX)` (the local 80 constant
already used by `assessWorkWindow`) and export it so `events.ts` and the
scheduler share one value; alternatively expose the event smoke as a pure
helper so every caller uses one overlay. Make the event system also raise the
seam for already-persisted active events, not only newly triggered ones.

### W-02 [Low] Observation and `manage_work_windows` do not fold active events

`projectWeatherView` and the work-window tool read only the cached seam, while
`workWindowBlock` and the scheduler dispatch gate also pass `activeEvents`. On
a seeded run with an active `wildfire_smoke` event the readout can say `open`
while the scheduler holds orders, and vice versa after a previous-day carry.

**Fix:** pass `{ activeEvents: state.events, completedTick: state.clock.ticks }`
to `assessWorkWindow` in both read paths (or have `assessWorkWindow` consult
`state.events` when the caller supplies none).

### W-03 [Low] The base smoke index is not calibrated as an episodic hazard

`workWindowForDay` is a uniform 0–100 daily draw, which gives 182 restricted
days out of 365 on seed `1`. The catalog says `wildfire_smoke` is a 0.12/year
event, but the baseline daily draw closes work on half the year and saturates
honey taint (stage 04). `lat.md/weather.md` documents the uniform draw, so this
is a calibration concern rather than a wiring defect.

**Fix:** separate the two concepts: keep a low climatological smoke baseline
(e.g. occasional spring/autumn intrusion) and let the `wildfire_smoke` event
raise it to 80 for its duration, or band the daily draw so restricted days
match the published hazard rate.

## Status

- Evidence classes: `doc-derived`, `source-verified`, `runtime-probed`
- Outcome: the work-window assessment is **live and consumed**, but the
  wildfire overlay is inconsistent across read paths and the baseline smoke
  frequency is high (182/365 restricted days).
