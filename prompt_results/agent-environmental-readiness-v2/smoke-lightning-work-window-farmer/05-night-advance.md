# 05 — Night advance

## Scope

Does the window and its alerts advance correctly each night so restrictions track
the season?

## Source verification (`source-verified`)

- `src/farmbench/engine/work-windows.ts#advanceWorkWindowNight` computes the
  upcoming day as `clock.day >= DAYS_PER_CROP_YEAR ? {yearIndex+1, day:1} :
  {yearIndex, day+1}`, draws `workWindowForDay`, and caches it in
  `extendedSystems.workWindow.today`. It returns the state untouched when the
  seam is absent.
- It is called in the nightly domain pass order in
  `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (around line 572)
  with `{ activeEvents: next.events, completedTick: clock.ticks }`.
- `src/farmbench/engine/observe-views.ts` spreads `workWindowAlerts(state)` into
  the observation alerts (around line 7630), and `projectWeatherView` reads the
  cached seam for `smokeIndex`,`lightningWindow` and the three verdicts.
- `src/farmbench/engine/weather.ts#createClimateSystem` enables the seam with
  the run seed on the first tick when it is absent (lines ~1409–1413), and
  `src/farmbench/tools/registry/work-windows.ts` action `enable` seeds it on
  demand.

## Runtime probe (`runtime-probed`)

- `advanceWorkWindowNight` from day 2 morning (seed 1) cached day 3
  `{smokeIndex: 58, lightningWindow: false}` — identical to
  `workWindowForDay('1', 0, 3)`.
- From day 365 it cached year 1 day 1 `{smokeIndex: 40, lightningWindow: false}`
  — identical to `workWindowForDay('1', 1, 1)`.
- A real session advanced day 2 → day 3 through the dispatcher (`advance_one_day`
  / `end_phase`) and the observation on day 3 showed the cached day-3 flags and
  `workwindow:smoke` alert.
- First phase tick on a fresh session enabled the seam
  (`smokeIndex: 97` on seed 2 day 1, matching `workWindowForDay('2',0,1)`).
- Alerts published with `severity: high`, `message` and
  `enablingTool: manage_work_windows` for smoke and lightning.

## What works

- The cached day and its flags follow the season day by day and across the year
  boundary.
- The observation and the `manage_work_windows` read share the same cached seam
  as the tool gates.
- Alerts are re-emitted each day from the seam and disappear on open days.

## What is broken or missing

1. **Day-1 morning has no seam before the first tick (Medium).** Fresh
   `createRun` state has no `extendedSystems.workWindow`; the only enabler is
   the first `climate` tick or an explicit `manage_work_windows action=enable`.
   A read at day 1 morning reports neutral `open` even when the seed's day-1
   flags are closed (seed 2: true `smokeIndex 97` vs reported open).
2. **Wildfire smoke is carried as `max(previous.smokeIndex)` rather than the
   event floor (High).** In `advanceWorkWindowNight`:
   `smokeIndex: Math.max(today.smokeIndex, previous.smokeIndex)`. It does not use
   `WILDFIRE_SMOKE_WORK_INDEX` (80), so the cached seam (and therefore
   observation alerts) does not reflect a live smoke event; only write gates
   that independently read `state.events` see it.
3. **Alerts do not advance with marginal days (Low).** `workWindowAlerts` emits
   only at `smokeIndex >= 55` and on lightning; `35–54` is visible only in the
   verdict `reasons`.
4. **`workWindowForecast` is computed from the raw draw, not the night cache**
   (Low for planning) — it cannot see a live event smoke floor.

## How to fix it

- Seed the seam at run creation (call `enableWorkWindows(state, seed)` in
  `createRun`), so day-1 reads are truthful.
- In `advanceWorkWindowNight`, substitute
  `Math.max(today.smokeIndex, WILDFIRE_SMOKE_WORK_INDEX)` when the wildfire
  event is active (and carry the event floor into `workWindowForecast`).
- Optionally add a marginal advisory alert for `35 <= smoke < 55`.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **night advance and year rollover work; first-morning seam and
  event-smoke caching are gaps**

