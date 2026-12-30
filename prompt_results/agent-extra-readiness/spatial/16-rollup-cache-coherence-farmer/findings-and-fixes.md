# Findings and fixes

Severity-ranked findings for the rollup-cache-coherence lens. Every finding
cites either a source file/symbol with its live-caller chain or a fixed-seed
`--seed 1` probe.

---

## F1 (Medium) — The rollup cache is not on the field-quality / NAV path, so the benchmark lens is only partially exercised

- **Evidence:** `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks`
  (line 1333, live caller `applyGridTickToState`) calls
  `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup`
  (line 1216) with per-cell `qDay`; `qDayRollup` never reads `RollupCache`.
  `src/farmbench/engine/scoring.ts:1586` consumes `zoneCropValues` from
  `state.gridQuality`. The only live `cachedZoneMean` caller is
  `src/farmbench/tools/registry/grid.ts#liveGridSummary` (line 73), which reads
  `moistureMm`. Probe 2: poisoning the cache left `qDayRollup` at `0.28`.
- **Impact:** A stale memoized mean *cannot* mask a quality change in NAV, but
  also the doc claim (`cachedZoneMean` doc comment: "Scouting / soil-test /
  observation readers must call this") describes a seam that is not wired.
- **Fix:** In `spatial/grid-tick.ts#closeNightChunks`, derive zone means via
  `cachedZoneMean` (or `cachedFieldRollup`) over a quality raster if that is
  the intended design; otherwise update the doc comment and
  `lat.md/spatial-realism.md#Parallel determinism and caching` to state that
  only `get_grid_status.zoneMoistureMm` uses the cache.

## F2 (Medium) — Field/zone quality (`qDay`) is invisible to the agent in `get_field_status`, `get_observation`, `get_zone_detail` and `get_management_zones`

- **Evidence:** probe 1
  (`probes/probe-01-orientation.seed1.out`): `get_field_status.mentionsQDay
  === false`, `get_observation.mentionsQDay === false`,
  `get_management_zones.mentionsQDay === false`. Probe 3:
  `fieldStatusMentionsQDay === false` after two days even though
  `state.gridQuality.fields.F-001.qDayByZone` exists. `rg qDay
  src/farmbench/tools/` finds only `tools/registry/grid.ts:120`.
- **Impact:** The agent can only see quality through `get_grid_status.lod`
  (which is populated from the process-global `lastGridTickStats()` — see F3);
  it cannot diagnose why field value dropped during a normal field read.
- **Fix:** In `src/farmbench/tools/registry/observability.ts` (`get_field_status`
  field-row builder), add:
  `fieldQuality: state.gridQuality?.fields[field.id] ? { qDay, qDayByZone, day } : null`,
  and the same in the zone rows (`zone.qDay`). Add a `gridQuality` block to
  `src/farmbench/engine/observe.ts#buildObservation`.

## F3 (Medium) — `get_grid_status` reads process-global `lastGridTickStats()` instead of the session's world

- **Evidence:** `src/farmbench/tools/registry/grid.ts:97`:
  `const stats = lastGridTickStats().find(...)`. The tool already has
  `context.gridWorld` (lines 50-64) and passes `world` to `gridMoistureMean`
  and `gridEntryFor`. `lastGridTickStats(world)` accepts a world argument.
- **Impact:** With two concurrent sessions (or a restored world), `lod.phase`,
  `dirtyBefore`, `dirtyClosed`, `fieldQDay` and `qDayByZone` can be another
  session's last tick, so the agent's quality readout can be wrong while the
  cache version (from `cache.scope`) is right.
- **Fix:** Change line 97 to
  `const stats = lastGridTickStats(context?.gridWorld).find((stat) => stat.fieldId === field.id);`.

## F4 (Medium) — Before the first tick the agent sees no zone means, no cache version and no quality

- **Evidence:** probe 1: `get_grid_status.liveGrid === null`, `cacheBeforeActing`
  is `{version:0, entries:0}`. `liveGridSummary` returns `null` unless
  `gridEntryFor(...)` exists; the entry is allocated only inside
  `applyGridTickToState` (`spatial/grid-tick.ts#ensureFieldGrid`).
- **Impact:** The "orientation" step of the agent loop cannot verify the cache
  or zone means before acting; the first `get_grid_status` readout is empty even
  though the field has a 1 m grid ref.
- **Fix:** Allocate the live grid for every field with a `gridRef` at session
  start (`createSession` → `ensureFieldGrid`) or lazily in
  `liveGridSummary` when `context.gridWorld` is present, so zone means and the
  cache version exist at orientation.

## F5 (Low) — `cachedFieldRollup`, `staleZoneMean` and `rollupCacheVersion` have zero live callers

- **Evidence:** `rg` over non-test `src/`:
  - `cachedFieldRollup` (`rollup-cache.ts:227`) — 0 callers;
  - `staleZoneMean` (`rollup-cache.ts:198`) — 0 callers;
  - `rollupCacheVersion` (`rollup-cache.ts:78`) — 0 callers.
  Only `tests/unit/parallel-rollup-cache.test.ts` imports them.
- **Impact:** Published helpers with no effect; the `staleEntries` machinery
  (kept in `markRollupDirty`) has no reader, so the stale-vs-fresh readout is
  unreachable.
- **Fix:** Remove them from the barrel/export surface or surface them in
  `tools/registry/grid.ts#liveGridSummary` (`cache: { ..., staleEntries,
  lastBumpReason, hits, misses }` and a `staleZoneMoistureMm` map).

## F6 (Low) — Dispatcher `rollupCache` operator telemetry never reaches the agent's observation payload

- **Evidence:** `src/farmbench/runner/dispatcher.ts:624
  #sessionOperatorTelemetry` and `session-commit.ts:42 #sessionSpatialTelemetry`
  compute `rollupCache: rollupCacheStats(...)` and `spatial.scopes`. The
  dispatcher passes `sessionOperatorTelemetry(session)` to
  `withObservationRounds` (`dispatcher.ts:1685-1689`), but
  `src/farmbench/tools/tool-codes.ts#withObservationRounds` (lines 113-134)
  copies only `rounds` and `phaseLocks`. The full object is only attached to
  the season operator output (`season/attempt.ts:700`).
- **Impact:** The prompt's requirement that the status payload surface cache
  version/bumps before `end_phase` is met only through `get_grid_status`, not
  through the observation the agent receives every turn.
- **Fix:** Extend `withObservationRounds` (or pass a wider telemetry type) to
  include `rollupCache: { version, bumps, hits, misses }` and
  `fieldQuality` in the `get_observation` payload.

## F7 (Low) — `notifyZoneCommits` invalidates every live cache in the process

- **Evidence:** `src/farmbench/engine/spatial/parallel/rollup-cache.ts:260
  #notifyZoneCommits` iterates `liveRollupCaches()` and calls `markRollupDirty`
  on all of them. Its live caller is `scheduler/index.ts:1197`, which has no
  session/world reference.
- **Impact:** One session's zone commit evicts another session's warm entries
  (correctness-safe; extra recomputes and misleading `bumps` counts in a
  two-session audit).
- **Fix:** Pass the committing session's `GridWorld` (or `RollupCache`) through
  the scheduler hook and bump only that cache; keep the global-cache bump for
  legacy callers.

## F8 (Info) — The two named probe surfaces do not exercise the cache

- **Evidence:**
  - `bun run farmbench smoke --seed 1` prints
    `kind: m0_noop_clock_smoke` and "does not run farm mechanics";
  - `scripts/bench/parallel-bench.ts` imports kernels/delta/LOD/shards but not
    `rollup-cache.ts`.
- **Impact:** A reviewer following the prompt's suggested probes would see no
  evidence of cache coherence from either command.
- **Fix:** Add a `--spatial` (or default) grid+zone day to the smoke command,
  and add a rollup-cache warm/bump/re-read assertion to the parallel bench.

---

## What works

- `createRollupCache` scoping and version-0 start (`probe 1`, `probe 2`).
- `cachedZoneMean` miss-then-hit and geometry/version-scoped keys (`probe 2`).
- `markRollupDirty` bump + clear + one-generation `staleEntries` (`probe 2`,
  `probe 3`).
- Dirty tick invalidation and coherent re-read in the live dispatcher loop
  (`probe 3`).
- Acres-weighted field quality via `qDayRollup` and NAV sensitivity to
  `qDayByZone` (`probe 3`).
- Unit tests `tests/unit/parallel-rollup-cache.test.ts` (7/7) and parallel
  determinism (`parallel-bench.ts`).
