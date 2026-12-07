# Findings and fixes

Ranked Critical / High / Medium / Low. Source-verified unless marked otherwise. Runtime not re-probed.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 3 |

## RC-1 (Medium) - `get_field_status` does not surface zone means, cache version/bumps or grid quality

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/observability.ts#getFieldStatus` (line 457).
- Why: the stage-1/8 requirement is that the agent see zone means, cache version and field quality before `end_phase`, otherwise a stale mean is invisible in a seeded run. `get_field_status` returns soil, stands, water budget, weed risk, prescriptions, etc., but no `gridQuality`, no zone mean and no rollup-cache version/bumps (a scoped search for `gridQuality|zoneMean|rollup|qDay|cache` finds zero matches in this file). Only `get_grid_status` exposes zone moisture and cache stats.
- Exact fix: in `getFieldStatus`, when `context.gridWorld`/`context.rollupCache`/`context.seed` are present, add per-field `gridQuality` (`state.gridQuality?.fields[field.id]`) and a `rollupCache` block (`scope`, `version`, `bumps`, `hits`, `misses`) mirroring `tools/registry/grid.ts:96-125`.
- Positive regression: force a quality change; `get_field_status` shows a bumped cache version and the new `qDay`/`qDayByZone`.
- Negative regression: with no grid world the new fields are absent and the existing payload is unchanged.

## RC-2 (Low) - `cachedFieldRollup` has no live caller

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedFieldRollup` (line 163).
- Why: only `cachedZoneMean` is called from production (`tools/registry/grid.ts:71`). `cachedFieldRollup` is exercised only by `tests/unit/parallel-rollup-cache.test.ts:97`. A published helper with no live caller is not an implemented loop.
- Exact fix: use `cachedFieldRollup` in the field-quality readout (it is the natural acres-weighted reader) or mark it test-only.
- Positive regression: a tool path returns the acres-weighted field mean through `cachedFieldRollup` and hits on repeat.
- Negative regression: removing it leaves the tool output byte-identical.

## RC-3 (Low) - Cache is invalidated on every tick, so it never hits across ticks

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` (line 1269).
- Why: `markRollupDirty` runs once per tick unconditionally (`tick:<phase>:<day>`), including clean and Night ticks. Any entry warmed in one phase is dropped at the next tick, so the memo only helps within a single phase. This is documented (`lat.md/spatial-realism.md#Parallel determinism and caching`) and cannot change math, but it limits the cache's value.
- Exact fix: bump only when a dirty chunk was actually written or a zone committed, or key entries by a content generation that changes only on writes.
- Positive regression: a clean tick leaves the version unchanged and a previously warmed mean still hits.
- Negative regression: a dirty tick still bumps and recomputes the changed mean.

## RC-4 (Low) - Zone commits invalidate every live world cache

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/parallel/rollup-cache.ts#notifyZoneCommits` (line 196), caller `src/farmbench/engine/scheduler/index.ts:1096`.
- Why: the scheduler has no session reference, so it bumps every live cache. Memo-only, but it couples sessions and contradicts "owning world" invalidation semantics.
- Exact fix: thread the committing session's cache into the scheduler hook.
- Positive regression: a commit in world A leaves world B's `version` unchanged.
- Negative regression: A recomputes the changed zone mean.
