# Stage 1 — Orientation

**Question:** under `--seed 1`, does the agent see zone means, cache version and
field quality before it acts?

## What the design says

- `lat.md/spatial-realism.md#Parallel determinism and caching` promises that
  `createRollupCache` memoizes zone means, `cachedZoneMean` is keyed by scope,
  field, zone, layer and dirty version, and `notifyZoneCommits` / dirty ticks
  keep session caches from returning stale means.
- `lat.md/engine-support.md#Zones and spatial readers` says zone readers and
  spatial health readers connect realism data to reports and that
  `zoneBriefingAlerts` / zone observation surface alerts.

## What the code does

- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache`
  (line 49) starts a cache at `version: 0` with empty `entries` and
  `staleEntries`; `GlobalRollupCache` is created at module load.
- A session gets its own cache in `createSession`
  (`src/farmbench/runner/dispatcher.ts` → `createGridWorld()`), and the
  dispatcher passes it to tools as `context.rollupCache`
  (`dispatcher.ts:1587`).
- The live grid entry is allocated lazily by
  `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` on the first
  tick. Before that, `get_grid_status` returns `liveGrid: null`
  (`src/farmbench/tools/registry/grid.ts#liveGridSummary` requires
  `gridEntryFor(...) !== undefined`).
- `get_field_status` (`src/farmbench/tools/registry/observability.ts`) has no
  `qDay` / `gridQuality` / cache fields at all (no `qDay` occurrences in the
  registry file). `get_observation` (`src/farmbench/engine/observe.ts`) also
  has no grid quality; the dispatcher attaches `withObservationRounds`, which
  copies only `rounds` and `phaseLocks` from
  `sessionOperatorTelemetry` (`src/farmbench/tools/tool-codes.ts#withObservationRounds`,
  lines 113-134) — the `rollupCache` block is dropped.

## Evidence — probe 1 (`probes/probe-01-orientation.seed1.out`)

- `rulesetId: realism_v1`, `gridTickEnabled: true`.
- Zones: `Z-01` 20 ac (yieldPotential 113), `Z-02` 20 ac (87).
- `cacheBeforeActing`: `version 0, entries 0, hits 0, misses 0, bumps 0`.
- `get_grid_status`: `grid` ref present (1 m, 200×809 cells) but
  `liveGrid: null`; no `zoneMoistureMm`, no `qDayByZone`, no cache `version`.
- `get_field_status`: `mentionsQDay: false`, `mentionsCache: false`.
- `get_observation`: `mentionsQDay: false`, `mentionsGridQuality: false`,
  `mentionsCacheVersion: false`.
- `get_management_zones`: `mentionsQDay: false`.
- `get_nav_breakdown`: `totalCents 22102280`, `growingCrops 0`.

## Verdict for this stage

**Partially working / not visible before acting.** The agent can orient on zone
layout and acreage, but before the first tick there is no live grid, so zone
means, cache version and field quality are all invisible. After the first tick
`get_grid_status` exposes them (see stage 2 and 5); `get_field_status` and
`get_observation` never expose `qDay`.

## Fix

- Either allocate the live grid at session start (`createSession` / first
  `get_grid_status` call) so zone means and cache version exist at orientation,
  or document that they appear after the first tick.
- Add `fieldQuality: { qDay, qDayByZone, day }` to `get_field_status` field
  rows from `state.gridQuality?.fields[fieldId]`, and a `grid` summary to
  `buildObservation` (`src/farmbench/engine/observe.ts`).

## Implementation status (2027-01-01)

**Fixed.** `liveGridSummary` now publishes a pre-tick preview (`allocated:
false`, cache scope/version/entries, strips, layer inventory,
`closeSkippedReason: "unallocated"`), so orientation shows the cache version
before any tick (F4). `get_field_status`, `get_zone_detail`,
`get_management_zones` and `buildObservation.grid` publish settled `qDay`
(F2), and the dispatcher's `get_observation` now carries the `rollupCache`
telemetry (F6). Evidence: probe 1 + `rollup-cache-coherence.test.ts`
("orientation before the first tick", "quality is visible ...").
