# Findings and fixes

Ranked Critical / High / Medium / Low. All source-verified; none runtime-probed. Counts
after enhancement: **Critical 0, High 0, Medium 1, Low 5** (original: Critical 0, High 0,
Medium 1, Low 4; NEW-01 added).

---

## Medium

### CS-1 - Module-global roll-up cache has a fixed scope shared by all world-less callers

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#globalRollupCache]],
  [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean]],
  [[src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState]] (line 1270)
- **Why:** `globalRollupCache` is a singleton created once with scope `world-1`. When no explicit world is passed
  (direct engine calls, raw runs, legacy tests), two callers share one key namespace. The zone key is
  `scope|fieldId|zoneId|layer|version` and does not include the grid geometry or strip identity, so a mean computed
  for one grid can be returned for another with the same field/zone/layer and the same version. The per-tick bump
  reduces but does not eliminate the window (a read between ticks of two worlds can collide).
- **Exact fix:** Require a world/cache for `cachedZoneMean`, or key the global cache by the field grid identity
  (e.g. `field.grid.fieldId` + geometry digest) instead of the constant `world-1` scope; or drop the global
  fallback and always allocate a per-run `GridWorld`.
- **Positive regression:** two grids with the same field/zone ids but different moisture must return their own
  means.
- **Negative regression:** one grid read twice at the same version still returns the memoized value with one miss
  then one hit.
- **Re-verified:** `rollup-cache.ts:117-125` (key omits geometry), `rollup-cache.ts:188` (singleton scope
  `world-1`), `grid-tick.ts:1270` (world optional). Reachability note: the only production reader,
  `tools/registry/grid.ts:71`, always passes the session cache, so the collision is latent for world-less/direct
  callers rather than live today. Severity kept at Medium because the fallback is the documented path for direct
  engine callers and tests.

---

## Low

### CS-2 - `notifyZoneCommits` invalidates every live cache process-wide

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#notifyZoneCommits]]
- **Why:** It walks the global `liveCaches` registry and bumps all caches, so a commit in session A discards
  session B's warm entries. Over-invalidation only: it forces recompute, never returns stale data.
- **Exact fix:** Pass the committing session's cache (or world) into `notifyZoneCommits` and bump only that one;
  keep the global sweep only for the shared default.
- **Positive regression:** a commit in A leaves B's `version` unchanged.
- **Negative regression:** the committing session's entries are cleared.
- **Improved fix:** the scheduler currently has no session or world reference (`scheduler/index.ts:190-195`
  documents this), so the fix needs a carrier: add `rollupCache?: RollupCache` to
  `SchedulerSystemOptions` (`scheduler/index.ts:2069-2076`), pass
  `options.gridWorld?.rollupCache` from `createStandardSystems` (`systems.ts:172-184`, where `gridWorld` is
  already available), and make `notifyZoneCommits(count, cache?)` bump the supplied cache plus the global
  default only. Regression to watch: a direct engine run without a world must still invalidate the global
  cache.

### CS-3 - `liveCaches` WeakRef registry is never pruned

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#liveRollupCaches]]
- **Why:** `createRollupCache` pushes a `WeakRef` per cache and nothing removes dead refs, so the array grows with every session/run for the process lifetime.
- **Exact fix:** Compact the array inside `liveRollupCaches` (filter out `deref() === undefined`) or use a `Set` and delete on disposal.
- **Positive regression:** after N sessions, registry length stays bounded.
- **Negative regression:** live caches are still returned and bumped.
- **Re-verified:** `rollup-cache.ts:47-49` (array), `65` (push), `70-77` (no pruning) (source-verified).

### CS-4 (Low, corrected evidence) - `cachedFieldRollup` has no live caller

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedFieldRollup]]
- **Why:** No production caller exists in `src/`. The original "only in its own module" wording is corrected: `tests/unit/parallel-rollup-cache.test.ts:16,97,108` imports and exercises it, so it is a tested helper with no live loop, not dead code.
- **Exact fix:** Wire it into the field roll-up read path, or mark it explicitly as a test/bench helper (or remove it).
- **Positive regression:** a consumer exercises it.
- **Negative regression:** removing it changes no hash.

### CS-5 - Zone cache key omits strip/grid identity

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#zoneKeyFor]]
- **Why:** The key is `scope|fieldId|zoneId|layer|version`; correctness relies entirely on a version bump whenever strips or geometry change. A same-version call with different strips returns the old mean.
- **Exact Fix:** Fold a strips/geometry digest (or the `FieldGrid` identity) into the key.
- **Positive regression:** same zone id with different strips misses and recomputes.
- **Negative regression:** identical input still hits.
- **Re-verified:** `rollup-cache.ts:117-125` (source-verified).

---

## New findings (enhancement pass)

### NEW-01 - `lastGridTickStats` is a module-global shared by every session

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#lastGridTickStats` (module variable at 274, written at 1273), read by `src/farmbench/tools/registry/grid.ts` (95, 106-120).
- **Why:** `lastStats` is a single module-level variable overwritten by every `applyGridTickToState` call in the process. `get_grid_status` then looks up the requested field id in that global (`lastGridTickStats().find(...)`) and reports its `lodDegraded`, `phase`, `dirtyBefore`, `dirtyClosed`, `qDayByZone` and `checksum` as if they belonged to the calling session. With two interleaved sessions (the probe's exact setup), session B can display session A's tick diagnostics for a shared field id. Diagnostics only - it never enters `FarmState` or a hash - but it is cross-session state leakage of the same class the probe targets, and the original report's "no shared mutable registry object was found on the session path" is too strong.
- **Exact fix:** move the last-tick stats onto the run-scoped `GridWorld` (e.g. `world.lastStats`) and have `applyGridTickToState` write it through `options.world`, with `lastGridTickStats(world?)` reading it; keep the module default only for world-less callers. Alternatively reset it in `createSession`/`resetGridTickStore`.
- **Positive regression:** two sessions ticking different grids return each their own `lastGridTickStats` from `get_grid_status`.
- **Negative regression:** a single session still reports the stats of its most recent tick, and a world-less direct call still gets the default store's stats.

## Enhancement pass summary

| Item | Disposition |
| --- | --- |
| CS-1 global rollup cache fixed scope | Confirmed (reachability nuance added; `rollup-cache.ts:117-125,188`) |
| CS-2 process-wide invalidation | Confirmed; fix improved (`scheduler/index.ts:190-195,2069-2076`, `systems.ts:172-184`) |
| CS-3 unpruned WeakRef registry | Confirmed (`rollup-cache.ts:47-49,65,70-77`) |
| CS-4 `cachedFieldRollup` no live caller | Corrected evidence: test-only helper (`tests/unit/parallel-rollup-cache.test.ts:16,97`) |
| CS-5 zone key omits strips/geometry | Confirmed (`rollup-cache.ts:117-125`) |
| NEW-01 `lastStats` cross-session leak | New (Low) |

Confirmed 4, corrected 1, invalidated 0, superseded 0, needs-runtime 0, new 1.
Overall verdict unchanged: **Partially functional** (the per-session path is isolated; module-global
diagnostics/fallback state is not). Runtime not re-probed.
