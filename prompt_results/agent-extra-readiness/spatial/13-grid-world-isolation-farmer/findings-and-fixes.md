# Findings and fixes

Ranked Critical / High / Medium / Low. All findings are source-verified unless marked otherwise. No runtime probe was performed (fixed setup: seed 42, `realism_v1`, standard diversified farm, 365 days; runtime not re-probed).

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 3 |

## GWI-1 (Low) - Zone commits invalidate every live world cache, not just the committing world

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/parallel/rollup-cache.ts#notifyZoneCommits` (line 196), live caller `src/farmbench/engine/scheduler/index.ts:1096`.
- Why: the stage-6 question is whether a zone commit bumps only the owning world's cache. `notifyZoneCommits` iterates `liveRollupCaches()` and calls `markRollupDirty` on every live world-scoped cache plus `globalRollupCache`. This is deliberate per `lat.md/spatial-realism.md#Parallel determinism and caching` ("bumps every live world-scoped cache"), and it is memo-only (cannot change engine math or hashes), but it couples sessions: session B's cache version advances because session A committed a zone.
- Exact fix: pass the committing session's cache (or world id) through the scheduler hook and invalidate only that cache; keep a broadcast variant for tests. If coupling is intentional, document it as an explicit cross-session invalidation rather than "owning world" semantics.
- Positive regression: two worlds A and B; commit a zone in A; assert B's `rollupCache.version` is unchanged and B's cached mean still hits.
- Negative regression: two worlds sharing a raster generation; commit in A; assert both A and B recompute identical values and that engine state hashes are unchanged.

## GWI-2 (Low) - WeakRef cache registry is never pruned

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache` (line 54), `liveRollupCaches` (line 70).
- Why: every `createRollupCache()` pushes a `WeakRef` into the module-level `liveCaches` array. Dead refs are filtered when read but never removed, so a long-lived process running many sessions accumulates dead `WeakRef` objects linearly.
- Exact fix: prune dereferenced-undefined entries inside `liveRollupCaches()`, or use a `FinalizationRegistry`/`Set` keyed by scope to remove dead refs.
- Positive regression: create and drop N caches; assert `liveCaches.length` stays bounded.
- Negative regression: a still-live cache remains reachable and is invalidated by `notifyZoneCommits`.

## GWI-3 (Low) - Stale citation: `get_grid_status` lives in tools/registry/grid.ts

- Evidence class: source-verified.
- File/symbol: actual owner `src/farmbench/tools/registry/grid.ts:134` (`gridToolEntries`, `get_grid_status` at line 138); `rollupCacheStats` telemetry is in `src/farmbench/runner/session-commit.ts:56`, surfaced by `src/farmbench/runner/dispatcher.ts:620`.
- Why: the audit prompt cites `src/farmbench/tools/registry/observability.ts` for `get_grid_status` and `dispatcher.ts` for `rollupCacheStats`. Neither symbol is in those files; the functionality exists at the current owners above. Stale reference only, no behavior gap.
- Exact fix: update the citation in the audit prompt/templates to `tools/registry/grid.ts` and `runner/session-commit.ts`.
- Positive regression: n/a (documentation).
- Negative regression: n/a (documentation).
