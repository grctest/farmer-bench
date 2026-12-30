# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/testing_prompts/59-cross-session-cache-isolation-probe.md`.

Method: fixed-seed runtime probes plus source inspection. Evidence classes are per finding.

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-01 | Medium | `src/farmbench/tools/registry/grid.ts:97` (`liveGridSummary`) calls `lastGridTickStats()` with no world, so `get_grid_status` reports another session's tick stats. Runtime: session B's own world stat was `phase: morning` while the tool returned `phase: afternoon` from session A. Agent-visible observation leak; state hash unaffected. Contradicts `lat.md/tool-plumbing.md` ("All of this is scoped to the session's `gridWorld`, so rasters never leak between runs"). | Pass the session world: `const stats = lastGridTickStats(world).find((stat) => stat.fieldId === field.id);`. Add a regression test with two sessions at different phases asserting `liveGrid.lod.phase` equals the queried session's `lastGridTickStats(session.gridWorld)` and not the global `lastGridTickStats()` value. |
| F-02 | Medium (latent) | Unscoped zone-commit delta queue. `src/farmbench/engine/crop-zone-commit.ts:2042` and `:2051` (`queueZoneRasterDeltas` in `writeZonePlots`) call `queueZoneCommitDelta(delta)` with no scope, while `src/farmbench/engine/spatial/grid-tick.ts:476` (`drainZoneCommitDeltas`) always drains the unscoped `pendingZoneCommitDeltas` map. Today the scheduler commit and grid tick run in the same synchronous tick, so the delta normally drains before another session runs; any await boundary or direct `applyZoneDECommit` call would apply one session's N/P/K/spray delta to another session's raster. | Thread a scope (`GridWorld` or `seed`) from `applyZoneDECommit`/`applyZoneCompletion` through `writeZonePlots` to `queueZoneRasterDeltas`, and call `queueZoneCommitDelta(delta, scope)`. When a world/seed scope is supplied, `drainZoneCommitDeltas` must not read the unscoped map (or key the unscoped fallback by `${seed}::${fieldId}::${zoneId}`). Add a regression test: session A queues a delta for `F-001/Z-01`, session B ticks `F-001`, assert B's `gridLiveChecksum` is unchanged and only A applies the delta. |
| F-03 | Low | `src/farmbench/runner/session-commit.ts:50` (`sessionSpatialTelemetry`) exposes `scopes: liveRollupCacheStats()`, which lists every live cache in the process. Runtime: one session's telemetry reported two scopes (`world-1`, `world-2`). Only scope names/versions/counts leak, never values. | Filter to the session's own cache (`liveRollupCacheStats().filter((entry) => entry.scope === session.gridWorld.rollupCache.scope)`) or drop `scopes` from the per-session payload. |
| F-04 | Low | `src/farmbench/tools/input-schema-fallbacks.ts:863-886` (`SURFACE_CACHE` / `handlerArgSurfaceFor`) returns the cached `Set` by reference. The type is `ReadonlySet` only at compile time; a caller mutation would corrupt validation for future sessions in the process. Runtime: `Object.isFrozen(surface) === false`. | Cache an immutable representation (sorted `readonly string[]` or plain frozen object) and build a fresh `Set` per call, or return `new Set(cached)` from `handlerArgSurfaceFor`. Add a test that mutating one returned set leaves the next call unchanged. |
| F-05 | Low | `src/farmbench/runner/session-snapshot.ts:147` (`restoreSessionMutable`) clears `rollupCache.entries` but leaves `staleEntries`, so `staleZoneMean` can report a generation computed from rolled-back rasters. Hits are unaffected. | Also call `session.gridWorld.rollupCache.staleEntries.clear()` (and optionally bump the version). Add a regression test: prime a mean, snapshot, mutate, restore, assert `staleZoneMean` is `undefined`. |
| F-06 | Low | `src/farmbench/validity/bundles.ts#compareRunArchives` (line 29) has no production caller in `src/` or `scripts/`; only `tests/unit/validity/scoring-validity.test.ts:408` uses it. The prompt's "independently seeded runs remain comparable" anchor is therefore not exercised by a live command. The comparator itself is pure and correctly reports `identical: false` when run ids/roots differ. | Wire it into archive verification or a CLI command (for example an archive diff subcommand) and surface the result, or document it as test-only and drop it from the live validity path. Add a fixed-seed regression that builds two independently seeded archives and asserts sorted differences and `identical: false`. |
| F-07 | Info | `src/farmbench/engine/spatial/parallel/rollup-cache.ts:260` (`notifyZoneCommits`) bumps every live cache, so a zone commit in session A invalidates session B's memo too. Values stay correct (memo-only) but concurrent sessions force each other's recompute. | Accept an optional target cache: `notifyZoneCommits(count, cache?)`; have `src/farmbench/engine/scheduler/index.ts:1197` pass the ticking world's cache when a world handle is available and keep the broadcast only for unscoped direct engine calls. |

## Positive and negative regression scenarios

- F-01: two sessions at different clock phases → `get_grid_status` phase matches the queried session's world; asserting equality with the other session's phase fails.
- F-02: queue a scoped delta in A, tick B, assert B checksum unchanged; tick A, assert the delta applied once.
- F-03: one session's telemetry scope list contains exactly its own `world-N` scope.
- F-04: mutate the set returned by `handlerArgSurfaceFor`, assert a second call is unchanged.
- F-05: rollback leaves no stale entries.
- F-06: two different-seed manifests compare with sorted `added`/`changed`/`removed` and `identical: false`.

## Notes

- Prior report contents were replaced: this pass re-derives findings and includes runtime probe evidence.
- Caching had no score effect in any probe: state hashes and NAV inputs were unchanged for identical seeds and distinct for different seeds.
- Out-of-scope items (farmer home life, succession) were not exercised.

