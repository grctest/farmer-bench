# Stage 3 — Dirty tick

**Question:** force a cell quality change and a real tick; does the cache
version bump and old entries clear?

## What the design says

- `lat.md/spatial-realism.md#Parallel determinism and caching`:
  "`applyGridTickToState` bumps the world cache at tick end with reason
  `tick:<phase>:<day>` only when rasters actually changed (dirty chunks ran or
  zone-commit deltas landed), so a clean or Night tick with no raster writes
  leaves warmed zone means valid across ticks."
- `lat.md/spatial-internals.md#Cell kernels`: Night is a real fourth kernel
  slice, and Night closes `q_day = prod Q_c^s_c`.

## What the code does

- `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` (line 1577)
  tracks `rasterChanged` (set when dirty chunks ran or zone-commit deltas
  changed rasters) and at tick end (lines 1864-1871) calls
  `markRollupDirty(options.world?.rollupCache ?? globalRollupCache, 'tick:<phase>:<day>')`.
- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#markRollupDirty`
  (line 88) increments `version` and `bumps`, moves the current entries to
  `staleEntries` (one generation), clears `entries`, and records
  `lastBumpReason`.
- On Night, `closeNightChunks` runs `closeDayCell` over dirty chunks and
  `qDayRollup` over the whole zone cell lists, writing `state.gridQuality`
  (`grid-tick.ts:1489`, `:1705-1717`).
- The scheduler also calls `notifyZoneCommits(committedZones)`
  (`src/farmbench/engine/scheduler/index.ts:1197`), which bumps every live
  world-scoped cache (and the global cache) after a real zone commit.

## Evidence — probe 3 (`probes/probe-03-live-dispatcher-loop.seed1.out`)

- After day 1: `qDayByZone { Z-01: 0.974833, Z-02: 0.974833 }`; warming the
  cache yields `version 4, entries 1, bumps 4, lastBumpReason tick:night:1`.
- Day 2 was a clean day on the first take (version stayed 4, entries 1), which
  confirms the "clean tick leaves warmed means valid" contract.
- With a seeded hail event active for the next day (`isEventActive('hail')`
  marks all chunks dirty), `advance_one_day` produced:
  - `version 4 → 8`, `bumps 4 → 8`,
  - `entries 1 → 0`, `staleEntries 0 → 1`,
  - `lastBumpReason: tick:night:2`,
  - `gridQuality.qDayByZone` moved `0.974833 → 0.969782`.
- `bun test tests/unit/parallel-rollup-cache.test.ts`: 7/7 pass, including the
  dirty-bump and two-session world-isolation cases.

## Verdict for this stage

**Working.** Every dirty tick that writes rasters bumps the version and clears
the entry; a clean tick leaves the memo intact. The cache is never consulted by
the quality path (see stage 5), so the bump cannot change engine math.

## Fix

None required for coherence. Optional: expose `lastBumpReason` / `staleEntries`
in `get_grid_status.liveGrid.cache` so the agent can observe the invalidation
event (see `07-live-callers.md`).

## Implementation status (2027-01-01)

**No code change needed for coherence; exposure done.** `get_grid_status`
publishes `cache.lastBumpReason`, `cache.staleEntries`,
`staleZoneMoistureMm` and `qDayCacheCoherent` (F5). Evidence: probe 3.
