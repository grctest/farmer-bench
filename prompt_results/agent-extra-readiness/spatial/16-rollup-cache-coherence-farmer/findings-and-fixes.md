# Findings and fixes (16 — Rollup-cache coherence farmer)

Severity counts: **1 high, 3 medium, 2 low**. Source-only audit; runtime not re-probed.

---

## HIGH-1 — Field quality never reaches NAV on the zoned path

**Evidence.**
- `closeNightChunks` → `qDayRollup` → `state.gridQuality` (`src/farmbench/engine/spatial/grid-tick.ts:1060-1078`, `1226-1232`).
- `gridQualityFactorFor` (`grid-tick.ts:232-245`) is called only from `src/farmbench/engine/crop-completion-harvest.ts:427`, `src/farmbench/engine/crop-completion.ts:1412` and `src/farmbench/engine/observe-views.ts:2406` (whole-field settlement + explain).
- Zoned harvest settles through `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` → `settleZonedHarvest` → `harvestZone`, with no `gridQualityFactorFor` reference.

**Impact.** A closed-cell quality change cannot move a lot's grade, yield or NAV on the shipped realism path. The rollup-coherence lens has no settlement consequence to protect.

**Fix.** Apply `gridQualityFactorFor(state, field.id, zoneId)` (per-zone mean) to the zoned harvest settlement before grading, and publish it in the zone explain block.

---

## MEDIUM-1 — Night quality writes do not invalidate the rollup cache

**Evidence.** `markRollupDirty` is called only when `rasterChanged` (`src/farmbench/engine/spatial/grid-tick.ts:1349-1355`); `rasterChanged` is set only by `updateDirtyChunks` on M/A/E. Night closes `qDay` (`grid-tick.ts:1043-1047`) and returns before `updateDirtyChunks` (`grid-tick.ts:1210-1260`), so no bump follows a quality close.

**Impact.** Any cached read of `qDay`/a Night-written layer would be stale until the next dirty M/A/E tick. Today `cachedZoneMean` only reads moisture, so it is latent, but the cache contract ("invalidated on every dirty tick") is violated for Night.

**Fix.** Set `rasterChanged = true` (or call `markRollupDirty` directly) when `closed.closed > 0`, and add a source-level test that a Night close bumps the world cache.

---

## MEDIUM-2 — Zone commits broadcast invalidation to every world

**Evidence.** `src/farmbench/engine/scheduler/index.ts:1169` calls `notifyZoneCommits(committedZones)`; `notifyZoneCommits` marks every live cache dirty (`src/farmbench/engine/spatial/parallel/rollup-cache.ts:223-231`).

**Impact.** Cross-session interference: A's commit clears B's warm entries and increments B's agent-visible `bumps`/version. Values stay correct, but the per-run isolation and cache telemetry do not.

**Fix.** Thread the session's `rollupCache` into the scheduler context and invalidate only it; keep the global singleton for world-less calls.

---

## MEDIUM-3 — The rollup cache is telemetry-only; field quality bypasses it

**Evidence.** `cachedZoneMean` is called only by `get_grid_status` (`src/farmbench/tools/registry/grid.ts:71-90`); `cachedFieldRollup` has no caller; `qDayRollup` is called directly by `closeNightChunks` (`grid-tick.ts:1070`).

**Impact.** The coherence machinery never gates a quality or settlement read. A stale memo cannot mask a quality change in field quality or NAV, but the documented "cache keeps consumers coherent" story is not exercised: the settlement aggregate bypasses the cache.

**Fix.** Decide the contract: either route the field-quality computation through `cachedFieldRollup` (with the Night bump fixed) or document that the cache is a diagnostic memo only and stop presenting it as the settlement seam.

---

## LOW-1 — `get_field_status` does not expose cache stats

**Evidence.** `src/farmbench/tools/registry/observability.ts` has no rollup-cache read; only `get_grid_status` (`registry/grid.ts:96`) and the dispatcher status (`runner/session-commit.ts:56`) do.

**Fix.** Add `cache: { scope, version, bumps }` and the zone means to `get_field_status`, or state in the prompt/docs that `get_grid_status` is the cache observability surface.

---

## LOW-2 — Cache registry growth and non-reproducible scopes

**Evidence.** `liveCaches` WeakRefs are never pruned; `cache.scope` is `world-<counter>` from a module-global counter (`src/farmbench/engine/spatial/parallel/rollup-cache.ts:56-60`, `63-70`).

**Impact.** Unbounded array growth, and agent-visible scope names differ across processes for the same seed.

**Fix.** Prune dead WeakRefs while iterating; derive the scope from the run id/seed instead of a counter.
