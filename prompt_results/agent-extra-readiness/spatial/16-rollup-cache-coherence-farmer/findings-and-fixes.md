# Findings and fixes

Ranked Critical / High / Medium / Low. Source-verified unless marked otherwise. Runtime not re-probed.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 4 |

Enhancement pass: original counts 0/0/1/3 -> 0/0/1/4 (NEW-01 Low). All four originals confirmed.

## RC-1 (Medium) - `get_field_status` does not surface zone means, cache version/bumps or grid quality

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/observability.ts#getFieldStatus` (line 457).
- Re-verified: `observability.ts:457` still owns the tool, and its per-field payload (read through lines 498-780) carries scalar soil/stand/prescription/water/weed data but no `gridQuality`, zone mean or rollup-cache fields; `get_grid_status` exposes them at `tools/registry/grid.ts:96-125` (source-verified).
- Why: the stage-1/8 requirement is that the agent see zone means, cache version and field quality before `end_phase`, otherwise a stale mean is invisible in a seeded run. `get_field_status` returns soil, stands, water budget, weed risk, prescriptions, etc., but no `gridQuality`, no zone mean and no rollup-cache version/bumps (a scoped search for `gridQuality|zoneMean|rollup|qDay|cache` finds zero matches in this file). Only `get_grid_status` exposes zone moisture and cache stats.
- Exact fix: in `getFieldStatus`, when `context.gridWorld`/`context.rollupCache`/`context.seed` are present, add per-field `gridQuality` (`state.gridQuality?.fields[field.id]`) and a `rollupCache` block (`scope`, `version`, `bumps`, `hits`, `misses`) mirroring `tools/registry/grid.ts:96-125`.
- Fix assessment: **Valid as written**. `ToolInvocationContext` already carries `gridWorld`, `rollupCache` and `seed` (used by `grid.ts:52-60`), so no plumbing is needed; keep the new block absent when the context is missing to preserve the existing payload.
- Positive regression: force a quality change; `get_field_status` shows a bumped cache version and the new `qDay`/`qDayByZone`.
- Negative regression: with no grid world the new fields are absent and the existing payload is unchanged.

## RC-2 (Low) - `cachedFieldRollup` has no live caller

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedFieldRollup` (line 163).
- Re-verified: `cachedFieldRollup` (line 163) is called only from `tests/unit/parallel-rollup-cache.test.ts:97`/`:108`; `cachedZoneMean` is called from `tools/registry/grid.ts:71` (source-verified).
- Why: only `cachedZoneMean` is called from production (`tools/registry/grid.ts:71`). `cachedFieldRollup` is exercised only by `tests/unit/parallel-rollup-cache.test.ts:97`. A published helper with no live caller is not an implemented loop.
- Exact fix: use `cachedFieldRollup` in the field-quality readout (it is the natural acres-weighted reader) or mark it test-only.
- Fix assessment: **Valid as written**. The RC-1 fix is the natural consumer: report `cachedFieldRollup(cache, entry.field, layer, zones)` alongside the per-zone means.
- Positive regression: a tool path returns the acres-weighted field mean through `cachedFieldRollup` and hits on repeat.
- Negative regression: removing it leaves the tool output byte-identical.

## RC-3 (Low) - Cache is invalidated on every tick, so it never hits across ticks

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` (line 1269).
- Re-verified: the call `markRollupDirty(options.world?.rollupCache ?? globalRollupCache, "tick:<phase>:<day>")` is still unconditional at the end of every grid-enabled tick (`grid-tick.ts:1269-1272`) (source-verified).
- Why: `markRollupDirty` runs once per tick unconditionally (`tick:<phase>:<day>`), including clean and Night ticks. Any entry warmed in one phase is dropped at the next tick, so the memo only helps within a single phase. This is documented (`lat.md/spatial-realism.md#Parallel determinism and caching`) and cannot change math, but it limits the cache's value.
- Exact fix: bump only when a dirty chunk was actually written or a zone committed, or key entries by a content generation that changes only on writes.
- Fix assessment: **Needs improvement**. "Dirty chunk was actually written" needs a concrete signal: `updateDirtyChunks` can return a `rasterChanged` boolean (it already knows `dirtyChunks.length` and whether cells were processed), the reserved-kernel patch application can set the same flag, and the Night close should not set it (it writes `qDay`, not the raster layers the memo covers). Zone commits keep the existing `notifyZoneCommits` hook.
- Positive regression: a clean tick leaves the version unchanged and a previously warmed mean still hits.
- Negative regression: a dirty tick still bumps and recomputes the changed mean.

## RC-4 (Low) - Zone commits invalidate every live world cache

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/parallel/rollup-cache.ts#notifyZoneCommits` (line 196), caller `src/farmbench/engine/scheduler/index.ts:1096`.
- Re-verified: `notifyZoneCommits` (196-200) loops every WeakRef-registered cache; `runScheduler` calls it at `scheduler/index.ts:1096` (source-verified).
- Why: the scheduler has no session reference, so it bumps every live cache. Memo-only, but it couples sessions and contradicts "owning world" invalidation semantics.
- Exact fix: thread the committing session's cache into the scheduler hook.
- Fix assessment: **Needs improvement**. `globalRollupCache` (`rollup-cache.ts:188`) is used by direct engine calls that pass no world (`grid-tick.ts:1269-1270`); a session-only hook would leave it stale. Either keep invalidating the global cache as a fallback or prove no direct-call reader consults it, and drop WeakRef entries whose targets are gone while touching the registry.
- Positive regression: a commit in world A leaves world B's `version` unchanged.
- Negative regression: A recomputes the changed zone mean.

## New findings (enhancement pass)

## NEW-01 (Low) - Empty zones are weighted at quality 1 in the field rollup

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup` (lines 1209-1216); `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks` (lines 987-1005); `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField` (lines 396-405).
- Why: `zoneStripsForField` can allocate zero rows to a positive-acre zone when largest-remainder rounding runs out of rows (`rows <= 0 ? []`, `grid-tick.ts:400-403`). `closeNightChunks` then passes an empty cell list for that zone (`cellsByZone[zone.id] = cells.map(...)` over `[]`, `:989-995`), and `qDayRollup` assigns it mean 1 (`cells.length === 0 ? 1`, `:1209-1212`) while still adding `mean * zoneAcres` to the field-weighted sum (`:1215`). A degraded zone that rounds to zero rows therefore reads as perfect and pulls the field mean upward - hidden state in exactly the rollup this lens audits.
- Exact fix: skip zero-cell zones in the weighted sum (or assign every positive-acre zone at least one row in `zoneStripsForField`), and surface such a zone as `null`/`unassigned` rather than 1.
- Positive regression: a field whose smallest zone rounds to zero rows shows a field mean equal to the weighted mean of the measured zones, not pulled toward 1.
- Negative regression: when every zone has cells, `qDayRollup` returns byte-identical values to today.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| RC-1 | Confirmed; fix valid |
| RC-2 | Confirmed; fix valid |
| RC-3 | Confirmed; fix needs improvement (precise bump signal) |
| RC-4 | Confirmed; fix needs improvement (global-cache fallback) |
| NEW-01 | New (Low): zero-cell zones dilute the field quality toward 1 |

Evidence classes: all items source-verified with file:line; 0 runtime-probed, 0 committed-artifact, 0 historical. The 365-day run was not re-probed.
