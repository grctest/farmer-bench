# Findings and fixes (13 — Grid-world isolation farmer)

Severity counts: **2 medium, 3 low**. Source-only audit; runtime not re-probed.

Core isolation (per-world store, per-world cache, key scoping, deep-cloned rollback) is **PASS**; the findings are telemetry/invalidation leaks.

---

## MEDIUM-1 — `get_grid_status` mixes sessions' tick stats

**Evidence.**
- `src/farmbench/tools/registry/grid.ts#liveGridSummary` calls `lastGridTickStats()` with no world and uses its `lod.fieldQDay`, `qDayByZone`, `dirtyBefore/dirtyClosed`, `lodDegraded`, `cells`, `chunks`.
- `lastGridTickStats(world?)` returns `world?.lastStats ?? lastStats` (`src/farmbench/engine/spatial/grid-tick.ts:287-291`).
- `applyGridTickToState` writes the module-global `lastStats = stats` on **every** tick, even when a world is supplied (`grid-tick.ts:1358`).

**Impact.** With two concurrent sessions (same `F-001`), one session's `get_grid_status` can show the other session's per-zone closed means and dirty counts. This directly contradicts the per-session isolation lens.

**Fix.** Pass `context.gridWorld` at the call site; stop assigning the global `lastStats` when `options.world !== undefined`. Add a regression test with two worlds.

---

## MEDIUM-2 — Zone commits invalidate every live world's cache

**Evidence.** `src/farmbench/engine/scheduler/index.ts:1169` calls `notifyZoneCommits(committedZones)`; `notifyZoneCommits` (`src/farmbench/engine/spatial/parallel/rollup-cache.ts:223-231`) iterates `liveRollupCaches()` (every `WeakRef` in the module registry, `rollup-cache.ts:70-78`) and calls `markRollupDirty` on each.

**Impact.** A zone commit in session A clears session B's warm entries, increments B's `bumps`, and changes B's agent-visible cache version. Values stay correct, but the isolation guarantee and cache telemetry do not. The comment calls this intentional; it is still cross-run interference.

**Fix.** Scope the notification to the committing session: pass `session.gridWorld.rollupCache` (or the world) through the scheduler context and mark only that cache. If a global fallback is needed for world-less calls, use the global cache alone.

---

## LOW-1 — Cache registry grows forever and scope names are process-ordered

**Evidence.** `liveCaches` is appended on every `createRollupCache` and never pruned (`rollup-cache.ts:56-60`, `73-77`); `nextCacheScope`/`nextGridIdentity` are module counters (`rollup-cache.ts:56-58`, `92-100`).

**Impact.** Unbounded array growth across sessions; `cache.scope` (`world-1`, `world-2`, ...) and grid identities differ between processes, so agent-visible telemetry is not reproducible for the same seed.

**Fix.** Prune dead WeakRefs when iterating; derive the cache scope from the run id/seed (e.g. `run:<seed>:<uuid>`), and keep the grid identity in a WeakMap only (already).

---

## LOW-2 — `resetGridTickStore(world)` clears global stats

**Evidence.** `src/farmbench/engine/spatial/grid-tick.ts:334-340`: `resolveStore(world).clear(); lastStats = []; if (world !== undefined) world.lastStats = [];`

**Impact.** Disposing one world resets the module-global diagnostic view used by other world-less readers.

**Fix.** Reset `lastStats` only when `world === undefined`; otherwise reset only `world.lastStats`.

---

## LOW-3 — Dispatcher status lists every live cache scope

**Evidence.** `src/farmbench/runner/session-commit.ts:46-58` builds `spatial.scopes` from `liveRollupCacheStats()` (all registered caches, `rollup-cache.ts:236-256`); `dispatcher.ts:1466-1467` puts it in each session's status payload.

**Impact.** Each session sees other sessions' cache scopes/versions; harmless but misleading for isolation checks.

**Fix.** Filter to the session's own cache (`rollupCacheStats(session.gridWorld.rollupCache)`), and expose the all-scope listing only on an operator-only diagnostic tool.
