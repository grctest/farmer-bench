# Grid-world isolation and roll-up cache

## Scope

A zone mean computed in one grid world must never answer for another world's strips, and a mutated chunk must invalidate the corresponding roll-up in the same session.

Design anchors: `lat.md/spatial-internals.md` ("Cell addressing and hashing", "Shards and reference close"), `lat.md/design-decisions.md` ("Resource discipline", "Immutable state"), `lat.md/runner-internals.md` ("Concurrency and commit helpers").

## Source verified

- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#zoneKeyFor` (line 146) builds a key from `cache.scope`, a process-local grid identity (`gridIdentities` WeakMap, `gridIdentityFor`), `grid.fieldId`, `rows x cols @ cellM`, the ordered strip rectangles, layer, zone id and `v<version>`. Two `FieldGrid` objects that share a `fieldId` and geometry therefore cannot collide.
- `rollup-cache.ts#createRollupCache` assigns a unique `world-N` scope; `src/farmbench/engine/spatial/grid-tick.ts#createGridWorld` (line 355) pairs each session with its own `RollupCache`; `src/farmbench/runner/dispatcher.ts#createSession` (line 443) creates a fresh `GridWorld` per session.
- `rollup-cache.ts#markRollupDirty` (line 88) bumps `version`, moves the current generation to `staleEntries` and clears `entries`. `grid-tick.ts#applyGridTickToState` (line 1865) bumps the world's cache only when `rasterChanged` is true; `src/farmbench/engine/scheduler/index.ts` calls `notifyZoneCommits(committedZones)` (line 1197), which bumps every live cache (`rollup-cache.ts:260`) and is a no-op for zero commits.
- `src/farmbench/tools/registry/grid.ts#liveGridSummary` (lines 55-100) reads the session's own `context.rollupCache` for `zoneMoistureMm` via `cachedZoneMean`.

## Runtime probe (fixed seeds, 2026-12-29)

Script: `/tmp/cache-isolation-probe.ts`, `/tmp/session-cache-hits-probe2.ts`.

| Case | Observed |
|---|---|
| Two `FieldGrid`s, same `fieldId`, one cache | `meanA=16.5`, `meanB=100`, fresh recompute `100`; `misses=2, hits=0` |
| Same field, different strip set (`left` vs `right`) | `crossStrip` equals fresh `zoneMean` (key includes strips) |
| Process-global `globalRollupCache` across two worlds | `meanB=100`, not the primed `16.5`; `leaked=false` |
| Mutate a raster cell before bump | cached hit returns previous `16.5` (stale until bump, by design) |
| `markRollupDirty` | version `0 -> 1`, next read `140.25` equals fresh `zoneMean`, `staleEntries=1` |
| `markRollupDirty` on cache A | cache B version unchanged (`isolated=true`) |
| `notifyZoneCommits(0)` / `(2)` | `bumps` unchanged / `+1` |
| Session `get_grid_status` twice after one phase | first call `misses=2`, second `hits=2`; state hash unchanged |
| Interleaved 4-phase sessions (seeds 1 and 2) | independent scopes (`world-5`, `world-6`), independent rasters and cache stats |

State changes: cache-only. All recorded tool calls returned `code: "OK"`. No `stateHash` or `navCents` changed because of a cache hit. No engine/harness guard rejected a cache operation.

Rejection codes observed in supporting probes: `PHASE_NOT_ALLOWED` on `end_phase` at the reflection boundary (day 2 morning) and on `advance_one_day` while reflecting — expected clock gating, unrelated to caching.

Score effect: none. Roll-up entries never enter canonical state; a bump only forces recompute.

## Status

- Evidence class: `runtime-probed`
- Outcome: **Pass** — grid-world isolation and dirty invalidation hold; see [findings-and-fixes.md](findings-and-fixes.md) for the separate cross-session telemetry leak (F-01).

