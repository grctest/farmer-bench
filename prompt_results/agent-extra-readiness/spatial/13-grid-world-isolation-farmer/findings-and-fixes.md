# Findings and fixes — run-scoped grid-world isolation

Severity order: Medium → Low (no Critical/High: world/raster/cache isolation is real and runtime-proven; the suspected cross-world memo leak is absent). Every finding cites a file/symbol pair with its live-caller chain or a `--seed 1` probe actually executed today (see [README.md](README.md)). `[SOURCE]` = direct read; `[PROBE]` = executed.

---

## F1 — Medium: spatial telemetry is operator/season-only, not agent-observable

**File/symbol:** `src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry:540-570` computes `{seed, rollupCache:{version,bumps,entries,hits,misses,lastBumpReason}, spatial:{checksum,scopes}}`; it is consumed at `dispatcher.ts:1512` by `withObservationRounds` and at `season/attempt.ts:646`. `src/farmbench/tools/tool-codes.ts#withObservationRounds:114-129` adds only `rounds` to the agent's `get_observation` payload. `src/farmbench/tools/registry/grid.ts#get_grid_status:143-180` shows a checksum only in conditional `liveGrid`, with no cache stats or scope.

**Impact:** the agent cannot see which world/cache it owns, its live checksum, cache version or bump count — so cross-world leakage is undetectable from the public tool surface, contrary to the prompt's observability expectation.

**Fix:** add `{seed, worldScope, liveChecksum, rollupCache:{version,bumps,lastBumpReason}}` to `get_observation` data and `get_grid_status` rows for grid-enabled sessions; keep operator telemetry unchanged.

---

## F2 — Medium: `createSession`'s `gridSnapshots` resume option has no production caller

**File/symbol:** `src/farmbench/runner/dispatcher.ts#SessionOptions.gridSnapshots:250` and `#createSession:392-394` restore persisted records into a fresh world. Repo-wide grep finds no caller passing this option in `src/`, `scripts/`, or `tests/`; `createSession` callers (e.g. `performance.ts:474`, season/attempt) pass no snapshots. The only replay path is `src/farmbench/cli/commands/replay.ts:104` calling `persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay`, which reports but does not tick.

**Impact:** the one hook that would exercise a fresh world from persisted truth in a live session is a published helper with no caller; two-session resume/isolation cannot be tested through the public runner.

**Fix:** add `farmbench replay --resume --until-day N` that reads `readLatestGridSnapshots` and calls `createSession(run, ..., {gridSnapshots})`, then advances through the dispatcher; add an integration test that resumes two runs in parallel worlds.

---

## F3 — Low: `globalRollupCache` fallback can be shared by world-less direct calls

**File/symbol:** `src/farmbench/engine/spatial/parallel/rollup-cache.ts#globalRollupCache:188` is created once; `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:665-668` calls `markRollupDirty(input.world?.rollupCache ?? globalRollupCache, ...)`. When `applyGridTickToState` is called without `options.world` (possible for direct engine callers and legacy tests), all such calls share the singleton. `lat.md/spatial-realism.md#Parallel determinism and caching:29` claims the global cache exists "only for the scheduler's one-line hookup" — the source shows it is also the tick-time fallback.

**`--seed 1` probe:** both session-style worlds carried distinct scopes and isolated bumps, so no leak occurs on the normal dispatcher path. The fallback was source-verified, not probed with two world-less ticks.

**Impact:** a future caller that omits `world` for concurrent runs would share memo entries despite the run-scoped design; the doc's "only" claim is inaccurate.

**Fix:** require an explicit `world` for grid-enabled ticks (throw when absent and a grid exists) or stamp the fallback with the run seed; correct the doc to "module-global fallback for direct engine calls".

---

## F4 — Low: `cachedFieldRollup` has no live reader

**File/symbol:** `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedFieldRollup:163-180` has no caller; `cachedZoneMean:133-156` is live via `tools/registry/grid.ts:60`. `lat.md/spatial-realism.md#Parallel determinism and caching:29` names both as keyed cache entry points.

**Impact:** a doc-named cache helper is advisory-only; not a leak, but another "published helper with no caller" instance.

**Fix:** use `cachedFieldRollup` in `liveGridSummary` instead of mapping `cachedZoneMean` manually, or remove it and its doc mention.

---

## F5 — Low: two-session full-season isolation not runtime-probed

**File/symbol:** world-level isolation was probed directly (`createGridWorld()` ×2, scoped bumps, distinct checksums); `bun test tests/unit/parallel-rollup-cache.test.ts` passed 6/6 (25 expects) and `scripts/bench/parallel-bench.ts --seed 1 --ticks 2 --workers 0,1,2,4` printed `determinism 0/1/2/4/8 identical: true (hash a5888f60)`. No two concurrent 365-day sessions were ticked through the dispatcher.

**Impact:** "concurrent sessions stay isolated" is source-verified plus world-level probe, not a full-season runtime proof. Labeled accordingly.

**Fix:** add a two-session integration test/probe that interleaves `end_phase` calls for two seeds, mutates one world, and asserts independent `stateHash`, `gridLiveChecksum`, and `rollupCacheStats`.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | World/checksum/cache telemetry is operator-only, absent from agent observation |
| F2 | Medium | `createSession({gridSnapshots})` has no production caller |
| F3 | Low | `globalRollupCache` fallback shared by world-less ticks; doc overstates "only" hookup |
| F4 | Low | `cachedFieldRollup` has no live reader |
| F5 | Low | Full two-session season isolation not runtime-probed |

## Blocker

None. All probes ran; scratch bench outputs under gitignored `realism/bench/` were removed by the auditor, and no source/test/config/doc/golden file was modified.
