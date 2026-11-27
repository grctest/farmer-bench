# Stage 2 — Warm the cache

**Verdict: PASS.** A first read misses and computes via `zoneMean`; a second read at the same version hits.

**Doc intent.** `lat.md/spatial-realism.md#Parallel determinism and caching`: "a miss recomputes `zoneMean` once and stores it"; `lat.md/design-decisions.md#Resource discipline`: caches are per-world, memo-only.

**Source-verified.** `createRollupCache` (`src/farmbench/engine/spatial/parallel/rollup-cache.ts:54-67`) returns `version:0`, empty `entries`, scope `world-N` (or explicit scope). `cachedZoneMean` (`:133-156`) builds `zoneKeyFor` including `v${cache.version}` (`:117-125`); on a matching entry it increments `hits` and returns the stored value (`:147-151`), otherwise it increments `misses`, calls `zoneMean` and stores the value (`:152-155`). The only live warming caller is `liveGridSummary` in `get_grid_status` (`tools/registry/grid.ts:60`), for the `moistureMm` layer; `get_field_status` does not warm it.

**Runtime-probed.** `cache.init {"version":0,"entries":0,"hits":0,"misses":0,"bumps":0}`; `cache.hit {"m1":100,"m2":100,"stats":{"version":0,"entries":1,"hits":1,"misses":1,"bumps":0}}`.

**Agent impact.** Warming works mechanically; the agent cannot see the hit/miss counters, so it cannot reason about cost or freshness.

**Fix.** Expose counters via F-16-01; correct prompt wording from `get_field_status` to `get_grid_status` (F-16-04).
