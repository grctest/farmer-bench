# Stage 7 — Live callers

**Verdict: PARTIAL.** The cache core is live through three real callers; one published helper is dead, and the prompt's `dispatcher.ts#rollupCacheStats` citation is stale.

**Source-verified chains.**

- `createRollupCache` (`rollup-cache.ts:54`) → `GridWorld` creation (`grid-tick.ts:255-275`) and tests/bench.
- `markRollupDirty` (`:89`) → `updateDirtyChunks` (`grid-tick.ts:665-668`) and `notifyZoneCommits` (`:196-200`); `notifyZoneCommits` → `scheduler/index.ts:1012`.
- `cachedZoneMean` (`:133`) → `liveGridSummary` (`tools/registry/grid.ts:60`) — the **only** live reader. Notably `get_field_status` bypasses it and reads scalar `field.soil` (`observability.ts:518-528`).
- `cachedFieldRollup` (`:163`) → no live caller; tests only.
- `rollupCacheStats` / `liveRollupCacheStats` (`:98,:203`) → `sessionSpatialTelemetry` (`runner/session-commit.ts:51-57`), not `dispatcher.ts`. `sessionOperatorTelemetry` (`dispatcher.ts:538-572`) re-exports them; the prompt's citation points at the wrong file.
- `globalRollupCache` (`:188`) → `grid-tick.ts:666` fallback and tests.
- `qDayRollup` → `grid-tick.ts:788` (live), plus doc.

**Runtime-probed.** `notifyZoneCommits(1)` bumped both explicit caches (`c:2, c2:1`) via the `WeakRef` registry (`rollup-cache.ts:47-77,196-200`), confirming the global hook reaches live worlds.

**Agent impact.** A published cached field-rollup with no caller can mislead an auditor into believing field quality is memoized; in reality the direct aggregate is recomputed each Night.

**Fix.** Wire or retire `cachedFieldRollup`; correct the `dispatcher.ts` citation and add cache stats to the agent-visible tool.
