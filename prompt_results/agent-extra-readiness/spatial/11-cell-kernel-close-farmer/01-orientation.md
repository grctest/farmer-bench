# Stage 1 — Orientation

**Question:** under `--seed 1`, does the agent see grid geometry, per-cell quality channels and the
last closed day before it acts?

Design anchor: `lat.md/spatial-realism.md#Grid truth` (raster truth lives in the run-scoped grid
world, not farm state); `lat.md/simulation.md#Phase clock` (four phases, Night non-interactive).
Prompt requirement checked: `get_grid_status` (`src/farmbench/tools/registry/grid.ts`) and
`src/farmbench/engine/spatial/grid-tick.ts#lastGridTickStats` must surface `lastNightClosed`, closed
per-zone means and the `q_day` checksum **before `end_phase`**.

## What works (source-verified)

- `get_grid_status` is a read-only, `phase: '*'` tool (`tools/registry/grid.ts:134-145`), callable
  in every interactive phase before `end_phase`. It paginates fields and reports `grid` geometry
  (`cellM`, width/height/chunk cells), `gridRef`, active orders and dirty zones (`:187-242`).
- `liveGridSummary` (`grid.ts:49-132`) reads the **run-scoped** world via
  `gridEntryFor(context.seed, field.id, world)`, `gridLiveChecksum(world)`,
  `gridMoistureMean(...)` and `cachedZoneMean(...)`; the dispatcher supplies `gridWorld` and
  `rollupCache` per session (`runner/dispatcher.ts:431-460,1546-1547`). So geometry, live checksum,
  per-zone moisture means, zone strips and headland rows are genuinely available to the agent.
- `lastNightClosed` is published from the world-scoped entry (`grid.ts:104`), and the night-close
  `checksum` / `liveChecksum` are published (`:100-101`). `state.gridQuality` carries the canonical
  closed `qDay`, `qDayByZone`, year/day and checksum (`grid-tick.ts:239-254,1733-1740`).
- The bounded day-close receipt exists with per-channel means and three sampled cells
  (`GridDayCloseReceipt`, `grid-tick.ts:144-169`; `GRID_DAY_CLOSE_SAMPLES = 3`, `:136`).

## What is broken or missing for an AI agent

- **F1 [High] — closed per-zone means are erased on every non-Night tick.** `liveGridSummary` reads
  `lastGridTickStats()` with **no world argument** (`grid.ts:96`) and projects `fieldQDay` /
  `qDayByZone` from it (`:118-119`). But `applyGridTickToState` pushes M/A/E stats with
  `qDayByZone: {}` and `fieldQDay: 1` (`grid-tick.ts:1845,1847`; fallow Night branch `:1776,1778`).
  Since the agronomy system calls the grid tick on **all** phases (`agronomy.ts:2261-2265`), the
  first Morning tick after a Night close overwrites the global `lastStats` (`grid-tick.ts:1859`).
  An agent reading `get_grid_status` between `end_phase` calls during M/A/E therefore sees
  `fieldQDay: 1` and `qDayByZone: {}` — the kernel close is invisible exactly when the agent looks.
  The truth is still in `state.gridQuality.fields[fieldId]`, but the tool never reads it.
- **F4 [Low] — process-global stats bleed across sessions.** `lastGridTickStats()` defaults to the
  module-global `lastStats` (`grid-tick.ts:321-333`), even though a world-scoped API and
  `GridWorld.lastStats` now exist (`:340-356,1860`). The tool's no-arg call (`grid.ts:96`) can show
  another session's `lod`/`fieldQDay`/`qDayByZone`/dirty counters on a multi-session server.
- **F5 [Low] — per-cell quality channels and the day-close receipt have no public agent tool.**
  `dayClose` appears only in the Elysia observation/dashboard (`src/_elysia/app/src/sessions/observation.ts:4760-4772,5062-5063`;
  `src/_astro/src/components/game/grid-telemetry.tsx`). Grep over `src/farmbench/tools/**` finds no
  `dayClose`/`qWater`/channel-mean reader. The AI agent can see moisture means and zone means only.
- **F6 [Low] — receipt lost on resume.** `GridTickSnapshot` persists `thermalUnweighted`,
  `thermalCount` and `lastNightClosed` but **not** `lastDayClose`
  (`grid-tick.ts:1946-1957,1967-1980`); restore sets `lastDayClose: existing?.lastDayClose ?? null`
  (`:2022`).

## Fix (exact file/symbol)

- `src/farmbench/tools/registry/grid.ts#liveGridSummary`: source `fieldQDay` and `qDayByZone` from
  `state.gridQuality?.fields[field.id]` (with `yearIndex`/`day`/`checksum`) instead of
  `lastGridTickStats()`; keep `lastGridTickStats(world)` only for `lod` telemetry.
- `src/farmbench/tools/registry/grid.ts:96`: pass `world` — `lastGridTickStats(world)`.
- Add a bounded `dayClose` view (channel means, `thermalFallbackCells`, `zeroGdd`, up to
  `GRID_DAY_CLOSE_SAMPLES` cells) to `get_grid_status` or a new observe tool, sourced from
  `entry.lastDayClose`; persist `lastDayClose` in `GridTickSnapshot`/`restoreFieldGrid` so the view
  survives resume.

**Evidence:** source-verified; no fixed-seed dispatcher probe re-run (operator constraint).
