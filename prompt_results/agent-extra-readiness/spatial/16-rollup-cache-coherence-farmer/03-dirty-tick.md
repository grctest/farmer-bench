# Stage 3 — Dirty tick

A cell quality change and a real tick must bump the cache version and clear old entries.

## What works

`updateDirtyChunks` (`grid-tick.ts:519-669`) accumulates per-cell quality/weights and calls `markRollupDirty(world?.rollupCache ?? globalRollupCache, "grid-tick:<field>")` at `:665-668` after dirty writes. `markRollupDirty` (`rollup-cache.ts:89-95`) increments `version`/`bumps`, sets `lastBumpReason`, and clears `entries`. Zone commits additionally call `notifyZoneCommits` (`scheduler/index.ts:1012` → `rollup-cache.ts:196-200`) which bumps every live WeakRef-registered cache.

## What is broken or missing for an AI agent

`markRollupDirty` sits inside the dirty-only branch: a tick with no dirty chunks (or a Night-only close that changes `qDay`) does not bump the memo. Harmless today because no live reader caches `qDay`, but a future quality reader could retain a stale mean.

## How to fix it

Move a single `markRollupDirty(world.rollupCache, "tick:<phase>:<day>")` to the end of `applyGridTickToState` (`grid-tick.ts:969`) so every tick invalidates exactly once per world.

## Evidence

[source-verified] `grid-tick.ts:665-668,920-946`; `rollup-cache.ts:89-95,196-200`; `scheduler/index.ts:1012`. [runtime-probed] `markRollupDirty` bumped version 0→1, cleared entries, `lastBumpReason="probe-dirty"`.
