# Findings and fixes

Ranked Critical / High / Medium / Low. All source-verified; none runtime-probed. Counts:
**Critical 0, High 0, Medium 1, Low 4.**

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

### CS-3 - `liveCaches` WeakRef registry is never pruned

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#liveRollupCaches]]
- **Why:** `createRollupCache` pushes a `WeakRef` per cache and nothing removes dead refs, so the array grows with every session/run for the process lifetime.
- **Exact fix:** Compact the array inside `liveRollupCaches` (filter out `deref() === undefined`) or use a `Set` and delete on disposal.
- **Positive regression:** after N sessions, registry length stays bounded.
- **Negative regression:** live caches are still returned and bumped.

### CS-4 - `cachedFieldRollup` has no live caller

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedFieldRollup]]
- **Why:** Grep finds it only in its own module. Per the brief's stage-gate rule, a helper with no live caller is not an implemented loop.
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
