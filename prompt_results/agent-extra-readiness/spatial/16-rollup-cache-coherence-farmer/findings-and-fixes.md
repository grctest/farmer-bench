# Findings and fixes — rollup-cache-coherence farmer

Four open findings after re-running against current source. The suspected "stale memo masks a quality change" seam is RESOLVED and is not counted as an open finding.

## F-16-01 (MEDIUM) — Cache version/bumps and field quality are absent from agent tools

**Claim under audit:** Prompt section 4 requires `get_field_status` and dispatcher telemetry to surface zone means, cache version/bumps and field quality before `end_phase`.

**Live-caller chain / source:** `rollupCacheStats`/`liveRollupCacheStats` (`rollup-cache.ts:98,203`) → `sessionSpatialTelemetry` (`runner/session-commit.ts:49-58`) → `sessionOperatorTelemetry` (`runner/dispatcher.ts:538-572`) → season result; the agent-facing `withObservationRounds` forwards only round counts, and `get_field_status` (`tools/registry/observability.ts:438-…`) has no grid/cache fields. Only `get_grid_status` (`tools/registry/grid.ts:39-75`) projects one cached moisture mean.

**Evidence:** [source-verified] caller chain above + grep of `buildObservation` (`engine/observe.ts`) with no grid reference. [runtime-probed] harness cache stats change but no tool exposes them.

**Agent impact:** An agent cannot see that a memo was invalidated or attribute a NAV move to a zone quality change.

**Exact fix:** Add `rollupCache` and `gridQuality` blocks to `get_field_status` rows (and optionally `buildObservation`), sourced from `session.gridWorld.rollupCache` and `state.gridQuality`.

## F-16-02 (MEDIUM) — `cachedFieldRollup` has no live caller

**Claim under audit:** Prompt stage 5 requires the acres-weighted field rollup to consume cached zone means.

**Live-caller chain / source:** `cachedFieldRollup` (`rollup-cache.ts:163-180`) — repo-wide grep finds only its definition and tests; the live field rollup is `qDayRollup` at `grid-tick.ts:788`.

**Evidence:** [source-verified] repo-wide grep at 2026-11-28.

**Agent impact:** A published cached rollup is unwired; reader paths recompute or bypass it.

**Exact fix:** Use `cachedFieldRollup` from `get_grid_status`/`get_field_status` with the world cache, keeping `qDayRollup` as the Night-close settlement source.

## F-16-03 (LOW) — Invalidation is inside the dirty-only branch

**Claim under audit:** Prompt stage 3 requires every dirty tick to bump the version and clear entries.

**Live-caller chain / source:** `markRollupDirty` is called from `updateDirtyChunks` (`grid-tick.ts:665-668`), which `applyGridTickToState` only invokes when `entry.dirty.dirtyCount > 0` (`:920`). Zone commits are covered separately by `notifyZoneCommits` (`scheduler/index.ts:1012`); Night closes change `qDay` without a bump.

**Evidence:** [source-verified] control flow at `grid-tick.ts:911-946` and `:859-909`.

**Agent impact:** Safe today (no live reader caches `qDay`), but a newly wired quality reader could retain a stale value across a clean/Night tick.

**Exact fix:** Move the bump to a single choke point at the end of `applyGridTickToState` (`:969`) with reason `tick:<phase>:<day>`.

## F-16-04 (LOW) — Prompt/doc wording says warm via `get_field_status`

**Claim under audit:** Prompt section 2 instructs warming a zone mean with `get_field_status`.

**Live-caller chain / source:** `get_field_status` never calls `cachedZoneMean`; the seed-warmable cached mean is `zoneMoistureMm` in `get_grid_status` (`grid.ts:60`). `rollupCacheStats` is in `session-commit.ts:51`, not `dispatcher.ts`.

**Evidence:** [source-verified] grep of both tool files and the runner.

**Agent impact:** An agent following the documented persona warms nothing and may conclude the cache is dead.

**Exact fix:** Update the prompt/doc wording to `get_grid_status` and cite `session-commit.ts#rollupCacheStats`.


## Now-fixed items (removed from the open finding count)

- **F-16-R1 — Stale memo masking a quality change — RESOLVED:** `zoneKeyFor` embeds the dirty version (`rollup-cache.ts:124`), `markRollupDirty` clears entries (`:89-95`), and `updateDirtyChunks` calls it on real dirty writes (`grid-tick.ts:665-668`). [runtime-probed] pre-bump stale `25.798…` → post-bump fresh `28.298…`; `notifyZoneCommits` bumped both live caches. No fix required to the memo.- **F-16-R2 — `qDayRollup` / NAV path is live — RESOLVED:** `closeNightChunks` calls `qDayRollup` (`grid-tick.ts:788`) and `gridQualityFactorFor` reaches `crop-completion.ts:1297,1503`. [runtime-probed] `grid-tick-wiring.test.ts` 17/17 pass.- **F-16-R3 — Cache creation scope — RESOLVED:** `createRollupCache` starts at version 0 with an empty Map and a `world-N` scope (`rollup-cache.ts:54-67`); `createGridWorld` gives each run its own cache (`grid-tick.ts:255-259`). [runtime-probed] harness `cacheInit`.
