# Stage 1 — Orientation (can the agent see grid weather before acting?)

## Intent from the docs

- `lat.md/weather.md#Field weather` says live per-cell truth comes from `cellWeatherInputs` on
  the settlement path; `standardCellWeatherFor` is advisory-only.
- `lat.md/spatial-realism.md#Grid truth` says Night closes the running-day accumulators into
  `q_day`, `gridLiveChecksum` hashes live bytes, and LOD downgrades emit `GRID_LOD_DOWNGRADE`.
- `lat.md/spatial-internals.md#Level of detail` says `lodBriefingWarning` is projected verbatim
  and the grid tick emits `GRID_LOD_DOWNGRADE` into the Morning briefing.
- `lat.md/tool-plumbing.md#Grid observability tool` describes `get_grid_status` as a read-only
  observe tool that never dumps rasters.

## What works (source-verified)

- `src/farmbench/tools/registry/grid.ts#gridToolEntries` registers `get_grid_status` at order
  `1.7`, domain `observe`, phase `'*'`, `readOnly: true` (:134-144). It is imported and spread
  into the immutable registry at `src/farmbench/tools/registry.ts:51` and `:135` — so it is
  **exposed and reachable in every phase**, not a dead published helper.
- The dispatcher supplies the live grid context:
  `src/farmbench/runner/dispatcher.ts#createSession` creates `gridWorld` (:431) and passes
  `gridWorld`, `seed`, `rollupCache` into the tool invocation context (:1546-1547). Therefore
  `liveGridSummary()` in `grid.ts#gridToolEntries` returns a real object rather than `null`.
- The status row publishes geometry, `checksum`, `liveChecksum`, whole-field `moistureMm`,
  `zoneMoistureMm`, `lastNightClosed`, LOD telemetry (`degraded`, `warning`, `estMB`, `cells`,
  `chunks`, `dirtyBefore`, `dirtyClosed`, `fieldQDay`, `qDayByZone`), cache stats and zone strips
  (`grid.ts#liveGridSummary` :98-131).
- `GRID_LOD_DOWNGRADE` is real and wired: `grid-tick.ts#applyGridTickToState` emits one notice
  per downgraded field at :1614-1629 (`GRID_LOD_NOTICE_CODE` = `'GRID_LOD_DOWNGRADE'`, :129),
  keyed `NOTICE-GRID-LOD-<fieldId>`, deduplicated against state and pending notices. At the
  default 256 MB cap a 1 m grid fits (`spatial-internals.md#Level of detail`), so no downgrade
  fires on a normal run — the notice is correct but usually dormant.

## What is broken or missing for an agent

- **M1 — per-cell outcomes are not agent-readable in interactive phases.** `qDayByZone` in
  `grid.ts#liveGridSummary` (:119) is read from `lastGridTickStats()` (:96), not from the
  canonical `state.gridQuality` seam. `grid-tick.ts#applyGridTickToState` overwrites
  `lastStats` on **every** tick (:1859-1860): the Night branch pushes populated
  `qDayByZone`/`nutrientQByZone` (:1741-1754), but the next morning branch pushes
  `qDayByZone: {}` / `nutrientQByZone: {}` (:1836-1849). Night has zero agent rounds
  (`simulation.md#Phase clock`), so during M/A/E the tool reports an empty per-cell quality map.
- `nutrientQByZone` is produced at `grid-tick.ts:1483-1487` and carried in `GridFieldStats`
  (:210) but **never exposed by `get_grid_status`** (`grid.ts#liveGridSummary` returns only
  `lod.qDayByZone` at :119). `src/farmbench/engine/observe.ts#buildObservation` contains no
  `gridQuality`/`qDayByZone` projection (grep: no matches), so `get_observation` does not show
  it either. The only projections found are the operator dashboard
  (`src/_elysia/app/src/sessions/observation.ts:5081-5086`) and client telemetry, not the AI
  tool surface.
- The settled per-field quality (`state.gridQuality.fields[fieldId].qDayByZone`, written at
  `grid-tick.ts:1733-1740` and `:1861-1863`) is consumed by settlement
  (`gridQualityFactorFor`, :274-287) but has **no read tool/observation**. An agent can reason
  about the effect only through downstream cash/harvest numbers, not the cause.

## How to fix

- In `src/farmbench/tools/registry/grid.ts#liveGridSummary`, source `qDayByZone` (and add
  `nutrientQByZone`) from `state.gridQuality?.fields[field.id]` plus the entry's
  `lastDayClose` channels, not from `lastGridTickStats()`. Keep the bounded shape (zone map,
  never per-cell arrays) and label it `settled` vs `last-tick`.
- Add the same bounded block to `src/farmbench/engine/observe.ts#buildObservation` (or
  `get_field_status` in `tools/registry/observability.ts`) so the agent sees it without a
  dedicated probe.
- Preserve the Night-close stats in `GridWorld.lastStats` until the next Night close instead of
  replacing them with empty M/A/E stats, or stamp the phase/source on every stat row.

## Evidence

All **source-verified**; no runtime probe. Live-caller chain for the read path:
`dispatcher.ts#createSession` → tool context (`gridWorld`, `seed`, `rollupCache`) →
`tools/registry.ts#TOOL_REGISTRY` → `grid.ts#gridToolEntries.invoke` →
`grid.ts#liveGridSummary` → `grid-tick.ts#lastGridTickStats` → `applyGridTickToState` (writer).
