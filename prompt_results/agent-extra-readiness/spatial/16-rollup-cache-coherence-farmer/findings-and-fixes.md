# Findings and fixes — rollup-cache-coherence farmer

Severity ordered. Probes executed with Node 26 (`/tmp/opencode/fb-probe-validity.mjs`); `bun` absent — see blocker.

## F-16-01 (HIGH) — cache version, bumps and field quality are not visible to the agent

**Source-verified chain.** `rollupCacheStats` and `liveRollupCacheStats` are called by `sessionSpatialTelemetry` (`src/farmbench/runner/session-commit.ts:45-58`), which feeds `sessionOperatorTelemetry` (`runner/dispatcher.ts:538-572`) and is stored in the season result as `operatorTelemetry` (`season/attempt.ts:646`). The dispatcher's agent-facing enrichment of `get_observation` is `withObservationRounds(data, sessionOperatorTelemetry(session), phase)` (`dispatcher.ts:1510-1516`), and that helper uses only `{ roundsUsed, roundsLeft }` (`tools/tool-codes.ts:114-128`). `get_field_status` (`tools/registry/observability.ts:432-…`) reports scalar `field.soil.*` values, not grid zone means or cache stats. The only live cached-zone-mean consumer is `liveGridSummary` in `get_grid_status` (`tools/registry/grid.ts:36-72`), which returns `zoneMoistureMm` but no version/bump/quality. The prompt cites `dispatcher.ts#rollupCacheStats` — that symbol is **not** in `dispatcher.ts`; it lives in `session-commit.ts:51`.

**Runtime-probed.** `cache.init {version:0, entries:0, hits:0, misses:0, bumps:0}` and after a dirty mark `bumps:1, lastBumpReason:'probe-dirty'` — the state exists and changes, but no tool projects it.

**Agent impact.** The farmer cannot tell that a memo was invalidated or that a zone mean changed; a stale reading could be mistaken for settled truth, and NAV changes cannot be attributed to field quality from the tool surface.

**Fix.** Add `rollupCache: {version, bumps, entries, hits, misses}` and `gridQuality: {qDay, qDayByZone}` to `get_field_status` rows (from `session.gridWorld.rollupCache` and `state.gridQuality`), or extend `withObservationRounds` to forward `rollupCache`/`spatial.checksum`. Correct the stale citation in the prompt/doc.

## F-16-02 (MEDIUM) — `cachedFieldRollup` has no live caller

`parallel/rollup-cache.ts:163-180` is published and unit-tested (`tests/unit/parallel-rollup-cache.test.ts:91-103`) but no `src/` caller exists; field quality is computed by `qDayRollup` directly (`grid-tick.ts:788`). Fix: either use `cachedFieldRollup` in the read path (`tools/registry/grid.ts`) or mark it a bench/test helper in docs.

## F-16-03 (MEDIUM) — only dirty-tick cells bump the cache; clean ticks do not

`updateDirtyChunks` (`grid-tick.ts:519-669`) returns early when `dirtyChunks.length === 0` (`:543`), so its `markRollupDirty` call at `:665-668` is skipped. Zone commits are covered separately by `notifyZoneCommits` (`scheduler/index.ts:1012` → `rollup-cache.ts:196-200`). If any future reader caches a mean from a raster mutated outside those two hooks, it would retain a stale value. Fix: move the bump to `applyGridTickToState` at a single choke point (once per tick per world) rather than inside the dirty-only branch.

## F-16-04 (LOW) — prompt's "warm with `get_field_status`" does not match the code

`get_field_status` never calls `cachedZoneMean`; the seed-1-warmable cached mean is `zoneMoistureMm` inside `get_grid_status` (`grid.ts:60`). Fix the audit prompt/doc wording; functionally, the cache is warmable through `get_grid_status` only for the moisture layer.

## F-16-05 (LOW) — coherence core verified

`createRollupCache` starts at version 0 with empty entries and a `world-N` scope (`rollup-cache.ts:54-67`); `zoneKeyFor` embeds `v${version}` (`:117-125`); `markRollupDirty` increments version/bumps and clears all entries (`:89-95`); `notifyZoneCommits` bumps every live cache (`:196-200`). **Runtime-probed:** miss→hit (`hits:1, misses:1`), after mutating a cell `cachedZoneMean` returned stale `100`, after bump it returned fresh `110`; `notifyZoneCommits(1)` bumped both live caches. `qDayRollup` changed by `0.1667` for a changed cell. No fix needed to the memo.

## Blocker / non-findings

`bun` is not installed (`bun: command not found`). `bun run farmbench smoke --seed 1`, `bun test tests/unit/parallel-rollup-cache.test.ts`, `bun scripts/bench/parallel-bench.ts` were **not** run. No benchmark timing, cache hit rate over 1,460 ticks, or terminal NAV comparison is claimed.
