# Step 3 — Proposed optimizations (prose only)

Evidence: **[SRC]**. No source file was changed.

## O-3: observation cache reuse (Medium)
**Location**: `src/farmbench/tools/registry/observe.ts:311`, `src/farmbench/engine/observe.ts#cachedObservation:674`.
Replace `...buildObservation(state, { includeYesterday?, seed? })` with `...cachedObservation(state, { includeYesterday?, seed? })` and keep `rumours: seededBriefingRumours(...)` applied after the cached payload. `observationCacheKey` (`observe.ts:642`) already covers the exact supplied option set, so no stale cross-session view can be served. Re-check `lat.md/runner-internals.md#Observation and result caching` still matches.

## O-4: bound the rollup cache (Medium)
**Location**: `src/farmbench/engine/spatial/parallel/rollup-cache.ts:49,70-77,133-156`.
Introduce `MAX_ROLLUP_ENTRIES` (FIFO, like `rng.ts:130-131`) evicted inside `cachedZoneMean` before/after `cache.entries.set`, and `liveCaches.splice` filtering of dead refs in `liveRollupCaches`. Keep the `(scope, field, zone, layer, version)` key and the dirty-version bump semantics unchanged.

## O-5: RNG scratch buffer (Low, optional)
**Location**: `src/farmbench/core/rng.ts#drawUniform:180-214`.
A bounded `Uint8Array`/`DataView` scratch could remove per-draw allocation. Must prove identical framed blake2b input against golden vectors; the framed prefix cache at `:128-171` already removes the largest repeated work, so the payoff is small.

## Guardrails kept
No value, draw, system order, or hash domain prefix changes; no concurrency introduced into commit order; no golden fixture or reference-year baseline update.
