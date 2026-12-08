# Findings and fixes

Ranked Critical / High / Medium / Low. All findings are source-verified unless marked otherwise. No runtime probe was performed (fixed setup: seed 42, `realism_v1`, standard diversified farm, 365 days; runtime not re-probed).

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 -> 1 (NEW-1, enhancement pass) |
| Low | 3 |

## GWI-1 (Low) - Zone commits invalidate every live world cache, not just the committing world

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/parallel/rollup-cache.ts#notifyZoneCommits` (line 196), live caller `src/farmbench/engine/scheduler/index.ts:1096`.
- Why: the stage-6 question is whether a zone commit bumps only the owning world's cache. `notifyZoneCommits` iterates `liveRollupCaches()` and calls `markRollupDirty` on every live world-scoped cache plus `globalRollupCache`. This is deliberate per `lat.md/spatial-realism.md#Parallel determinism and caching` ("bumps every live world-scoped cache"), and it is memo-only (cannot change engine math or hashes), but it couples sessions: session B's cache version advances because session A committed a zone.
- Exact fix: pass the committing session's cache (or world id) through the scheduler hook and invalidate only that cache; keep a broadcast variant for tests. If coupling is intentional, document it as an explicit cross-session invalidation rather than "owning world" semantics.
- Positive regression: two worlds A and B; commit a zone in A; assert B's `rollupCache.version` is unchanged and B's cached mean still hits.
- Negative regression: two worlds sharing a raster generation; commit in A; assert both A and B recompute identical values and that engine state hashes are unchanged.
- Re-verified: `rollup-cache.ts:196-200` broadcasts to every live cache; live caller `scheduler/index.ts:1096`; the scheduler holds no session reference (`rollup-cache.ts:190-195`) (source-verified).
- Fix assessment: **Needs improvement**. Narrowing the invalidation needs a world id threaded through `runScheduler`, and a missed invalidation returns a stale zone mean (a correctness risk) - strictly worse than a cache miss. Recommend keeping the broadcast as the default and, if narrowed, passing the owning cache explicitly with a broadcast fallback for the global/default path. The proposed "negative regression" is really a second positive scenario; a true negative test is that no cache entry survives a commit that touched its raster generation.

## GWI-2 (Low) - WeakRef cache registry is never pruned

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache` (line 54), `liveRollupCaches` (line 70).
- Why: every `createRollupCache()` pushes a `WeakRef` into the module-level `liveCaches` array. Dead refs are filtered when read but never removed, so a long-lived process running many sessions accumulates dead `WeakRef` objects linearly.
- Exact fix: prune dereferenced-undefined entries inside `liveRollupCaches()`, or use a `FinalizationRegistry`/`Set` keyed by scope to remove dead refs.
- Positive regression: create and drop N caches; assert `liveCaches.length` stays bounded.
- Negative regression: a still-live cache remains reachable and is invalidated by `notifyZoneCommits`.
- Re-verified: `rollup-cache.ts:47-49` (module array of `WeakRef`), `:54-67` (push on create), `:70-77` (filter on read, no prune) (source-verified). Fix is valid as written; in-place pruning inside `liveRollupCaches` is the smallest change.

## GWI-3 (Low) - Stale citation: `get_grid_status` lives in tools/registry/grid.ts

- Evidence class: source-verified.
- File/symbol: actual owner `src/farmbench/tools/registry/grid.ts:134` (`gridToolEntries`, `get_grid_status` at line 138); `rollupCacheStats` telemetry is in `src/farmbench/runner/session-commit.ts:56`, surfaced by `src/farmbench/runner/dispatcher.ts:620`.
- Why: the audit prompt cites `src/farmbench/tools/registry/observability.ts` for `get_grid_status` and `dispatcher.ts` for `rollupCacheStats`. Neither symbol is in those files; the functionality exists at the current owners above. Stale reference only, no behavior gap.
- Exact fix: update the citation in the audit prompt/templates to `tools/registry/grid.ts` and `runner/session-commit.ts`.
- Positive regression: n/a (documentation).
- Negative regression: n/a (documentation).
- Re-verified: `tools/registry/grid.ts:134-138` (`gridToolEntries`, `get_grid_status`); `runner/session-commit.ts:49-58` (`sessionSpatialTelemetry`, `rollupCacheStats`); `runner/dispatcher.ts:620-621` surfaces it (source-verified). No `get_grid_status` or `rollupCacheStats` symbol exists in `tools/registry/observability.ts` or `runner/dispatcher.ts` respectively.

## New findings (enhancement pass)

### NEW-1 (Medium) - `lastGridTickStats` leaks per-field stats across worlds and sessions
- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts#lastGridTickStats` (`:273-279`), written unconditionally at `:1273`; read by `src/farmbench/tools/registry/grid.ts#liveGridSummary` (`:95`, `:115-120`).
- Why: `lastStats` is a module-level `let`, not a member of `GridWorld`, and `applyGridTickToState` replaces it for every world. `get_grid_status` then looks up the caller's field id in whatever stats the last tick (of any session in the process) produced. Two sessions with the same field id - or a new session reading before its first tick - can be shown another world's `qDayByZone`, `fieldQDay`, `phase`, `dirtyBefore/dirtyClosed`, `cells/chunks` and `tickChecksum`. `resetGridTickStore` would clear it but has no caller in `src/farmbench`. This directly contradicts the report's "observable per session" claim, although rasters and rollup caches remain isolated.
- Fix: move the last-tick stats onto `GridWorld` (e.g. `world.lastStats`) and have `liveGridSummary` read `context.gridWorld.lastStats`; keep the module global only as the direct-engine fallback. Canonical: `F11-02` in the cell-kernel-close report (graded Low there because it is diagnostics; here it is Medium because per-session observability is the audited property).
- Positive regression: two interleaved worlds with the same field id each read their own `qDayByZone`/checksum from `get_grid_status`.
- Negative regression: a single-session run's `get_grid_status` output is unchanged after the move, and the fallback global still serves direct engine calls.

## Enhancement pass summary

| ID | Disposition | Note |
|---|---|---|
| GWI-1 | Confirmed | Broadcast is deliberate/documented; fix needs improvement (threading risk). |
| GWI-2 | Confirmed | WeakRef registry never pruned; fix valid. |
| GWI-3 | Confirmed | Stale citation resolved to `grid.ts` and `session-commit.ts`. |
| NEW-1 | New | Module-global `lastGridTickStats` leaks stats across worlds; canonical `F11-02`. |

Counts: 3 confirmed, 0 corrected, 0 invalidated, 1 new. All claims source-verified; no runtime probe.
