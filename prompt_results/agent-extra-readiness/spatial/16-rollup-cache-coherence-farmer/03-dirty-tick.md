# Stage 3 — Dirty tick

**Verdict: PASS with a caveat.** A dirty-cell tick bumps the world cache version and clears entries; clean ticks and the Night close do not call the bump directly.

**Doc intent.** `lat.md/spatial-realism.md#Parallel determinism and caching`: "dirty-version invalidation must never change engine math"; prompt: "Force a cell quality change and a real tick; does the cache version bump and old entries clear?"

**Source-verified.** `updateDirtyChunks` (`src/farmbench/engine/spatial/grid-tick.ts:519-669`) writes moisture/nutrient quality and the running-day channels for dirty chunks, then calls `markRollupDirty(input.world?.rollupCache ?? globalRollupCache, \`grid-tick:${input.fieldId}\`)` (`:665-668`). `markRollupDirty` (`parallel/rollup-cache.ts:89-95`) increments `version` and `bumps`, sets `lastBumpReason`, and clears `entries`. `applyGridTickToState` (`:809-969`) only calls `updateDirtyChunks` when `entry.dirty.dirtyCount > 0` (`:920-946`), so clean M/A/E ticks skip the bump. Zone commits are covered independently by `notifyZoneCommits` in the scheduler (`scheduler/index.ts:1012` → `rollup-cache.ts:196-200`). Night close (`closeNightChunks`, `:677-800`) changes `qDay` but does not itself bump the cache.

**Runtime-probed.** `cache.dirty {"version":1,"stale":100,"fresh":110,"changed":true,"stats":{"version":1,"entries":1,"hits":2,"misses":2,"bumps":1,"lastBumpReason":"probe-dirty"}}`; `cache.notify {"c":2,"c2":1}` after `notifyZoneCommits(1)` bumped both live caches.

**Agent impact.** Coherence is maintained for the paths that exist, but the version bump is distributed across two hooks rather than one per-tick choke point (F-16-03).

**Fix.** Centralize `markRollupDirty` at the top of `applyGridTickToState` for each world with a tick reason.
