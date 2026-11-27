# Step 5 — Resource bounds

Source-verified inventory of the caps an optimization must respect. No changes were applied.

| Cache / structure | Symbol | Bound | Behavior at limit |
|---|---|---|---|
| RNG framed prefixes | `src/farmbench/core/rng.ts#prefixCache`, `MAX_PREFIX_CACHE_ENTRIES` | 1,024 entries | oldest evicted (insertion-ordered Map, lines 166-170) |
| Canonical subtree strings | `src/farmbench/core/canonical.ts#CANONICAL_STRING_CACHE` | WeakMap (GC-bound) | no explicit cap; keys are objects |
| System sets | `src/farmbench/engine/facade.ts#SYSTEM_SET_CACHE`, `SYSTEM_SET_CACHE_LIMIT` | 16 entries | full clear (lines 295-297) |
| NAV view | `src/farmbench/engine/facade.ts#NAV_CACHE` | WeakMap keyed by `FarmState` | GC-bound |
| Observation view | `src/farmbench/engine/observe.ts#OBSERVATION_CACHE`, `OBSERVATION_CACHE_LIMIT` | 16 per state | FIFO eviction (lines 677-681) |
| Rollup entries | `src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache#entries` | **none** | only cleared by `markRollupDirty`; grows by `(scope, field, zone, layer, version)` |
| Live cache registry | `src/farmbench/engine/spatial/parallel/rollup-cache.ts#liveCaches` | **none** | array of `WeakRef`s; deref'd entries are never compacted |
| Grid memory | `src/farmbench/engine/spatial/parallel/lod.ts#estimateGridMB`, `DEFAULT_MAX_GRID_MB` | 256 MB; `cells × layers × 4 / 1,048,576` | `decideLOD` walks 1 → 5 → 10 m and always warns when degraded |

## Findings relevant to step 5

- `createRollupCache` assigns a unique `world-N` scope and pushes a `WeakRef` into `liveCaches` on every call (lines 54-66). In a long-lived process that creates many rollup caches, the array grows monotonically even after the caches are collected. Add periodic compaction of dead WeakRefs (e.g. during `notifyZoneCommits`) — memo-only, so no hash effect.
- `cachedZoneMean` inserts one entry per distinct key and never evicts within a version. Keys are bounded by fields × zones × layers, but `scope` includes a monotonic counter, so a new cache per session plus no dirty bump means old entries remain reachable only if the cache is reachable; WeakRef keeps collectability. Still, add an `MAX_ENTRIES` FIFO cap to match the documented "bounded caches" design.
- `decideLOD` validates `base1mCells`, `maxGridMB`, and `requestedCellM`; `estimateGridMB` rejects non-safe-integer/negative inputs. `enforceLOD` throws if a degraded decision has a null warning (lines 69-80). No change needed.

**Runtime probe**: `bun run bench:tick` reported heap 4.8MB → 24.5MB (delta 19.67MB) for the realism case with `raster=3.7MB` — consistent with several live raster copies plus the unbounded registry, but not a leak proof (no repeated-run heap trend was measured).
