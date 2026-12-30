# 01 — Orientation

## Scope

`get_apiary_quality`, observation alerts; can the agent see smoke days,
work-window flags, and any forage restriction at the hives?

## What the design says

- `lat.md/weather.md#Work windows` — the work-window seam caches a seeded
  smoke index (0–100) and lightning flag, publishes a consolidated
  spray/harvest/outdoor assessment, and feeds `buildObservation`.
- `lat.md/livestock.md#Apiary` — the apiary observation projects siting,
  forage, bloom, mite and winter-risk evidence, and `get_apiary_quality` is the
  agent's readout for apiary quality.
- `lat.md/environmental-systems.md#Environmental readiness integration` —
  agents perceive environmental effects through `buildObservation`.

## What the code does (source-verified)

- `src/farmbench/engine/observe-views.ts#projectWeatherView` adds
  `smokeIndex`, `smokeRestrictIndex: SMOKE_RESTRICT_INDEX` (55) and
  `lightningWindow` to the observation `weather` block when
  `state.extendedSystems.workWindow` exists, plus a `workWindow` object with
  `spray` / `harvest` / `outdoor` statuses and a 3-day `workWindowForecast`
  (seeded `workWindowForDay`, same draw the Night pass uses).
- `src/farmbench/engine/observe-views.ts#projectApiaryBlocks` publishes, per
  colony: `forageIndex`, `forageGates` (including the `smoke` gate and
  `drought`), `taintReadout`, `smokeTaintPct`, `storedGrade`, `inBloom`,
  `waterL`, `splitReady`, `winterRisk`.
- `src/farmbench/engine/work-windows.ts#workWindowAlerts` emits a high-severity
  `workwindow:smoke` alert with enabling tool `manage_work_windows` when the
  cached index is ≥ 55, and a lightning alert.
- `src/farmbench/engine/bees.ts#apiaryAlerts` emits a medium-severity
  `apiary:smoke:{colony}` alert when `smokeTaintPct` ≥ 55.
- `src/farmbench/tools/registry/foundation.ts#apiaryQuality` (`get_apiary_quality`)
  returns `smokeTaintPct`, `forageIndex`, `droughtSeverity`, `inBloom`,
  `storedGrade`, `storageLossPct`, `honeyGrade` and the rest of the colony
  readout — but **no** `smokeIndex`, `smokeRestrictIndex`, `workWindow`,
  `forageGates`, `flyable` or `groundedReason`.

## Runtime probe (seed `1`, dispatcher)

1. Fresh `createRun({ seed: '1' })` + `createSession`, `manage_bees
   action=establish` ×2.
2. `get_observation`: top-level weather block carried `workWindow`
   (`spray/harvest/outdoor`), and the apiary block carried `forageIndex` and
   `forageGates`. `smokeIndex` was absent until the work-window seam existed;
   after `manage_work_windows action=enable`, `get_observation` reported
   `smokeIndex 42`, `smokeRestrictIndex 55`,
   `workWindow.spray.status: 'marginal'`, `reasons: ['smoke:42']`.
3. `get_apiary_quality` keys (verbatim list captured): includes `forageIndex`,
   `smokeTaintPct`, `droughtSeverity`, `storedGrade`, `storageLossPct`; does
   **not** include `smokeIndex`, `smokeRestrictIndex`, `workWindow` or
   `forageGates`.
4. With the cached smoke index forced to 80, `get_apiary_quality` reported
   `forageIndex: 0.007` (from 1.0 on clean air) and `smokeTaintPct: null` on a
   new colony — the index responds, but the driving smoke value is not
   explained in that payload.
5. `manage_work_windows action=read` returns `windows` and `alerts` (alert ids),
   not the raw `smokeIndex`; the raw index is only in the observation weather
   block.

## Findings

### O-01 [Medium] `get_apiary_quality` hides the smoke driver

The tool most naturally called for apiary planning publishes a
smoke-discounted `forageIndex` but none of the smoke inputs or the work-window
restriction. An agent cannot tell whether a low index came from rain, wind,
bloom or smoke without a second `get_observation` call, and the
`smokeIndex` / `smokeRestrictIndex` fields are only added to that weather block
when the seam exists.

**Fix:** extend the map in `src/farmbench/tools/registry/foundation.ts#apiaryQuality`:

- `smokeIndex: state.extendedSystems?.workWindow?.today.smokeIndex ?? null`
- `smokeRestrictIndex: SMOKE_RESTRICT_INDEX`
- `workWindow: assessWorkWindow(state, ...).spray` (or all three) with
  `enablingTool`
- `forageGates: projection.forageGates`
- `flyable` / `groundedReason` — reuse the fields already produced by
  `forageReadoutFor` in `src/farmbench/tools/livestock/registry-livestock-bees.ts`.

### O-02 [Low] Fresh sessions have no smoke readout until the seam is enabled

`state.extendedSystems.workWindow` is created by
`src/farmbench/engine/weather.ts#createClimateSystem` on the first tick or by
`manage_work_windows action=enable`. Before either happens the observation
weather block omits `smokeIndex` entirely (the dispatcher probe showed
`workWindow` with no `smokeIndex` because the seam was absent). The
first-turn agent sees a neutral work window with no explanation.

**Fix:** in the climate system path keep creating the seam as now, and in
`projectWeatherView` emit an explicit `smokeIndex: null` (or `0`) with a
`smokeBasis: 'work-window seam not enabled'` note when the seam is absent, so
absence is distinguishable from clean air.

## Status

- Evidence classes: `doc-derived`, `source-verified`, `runtime-probed`
- Outcome: orientation is **partial** — work-window and apiary forage/smoke
  data exist, but they are split across two tools and `get_apiary_quality`
  does not name the smoke restriction.
