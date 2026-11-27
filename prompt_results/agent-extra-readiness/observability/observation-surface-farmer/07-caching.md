# Stage 7 — Caching

Persona step: determine whether `cachedObservation` can return a stale snapshot across phases.

## Source-verified

- `OBSERVATION_CACHE` is a `WeakMap<FarmState, Map<string, Observation>>` (`observe.ts:628-629`), limit 16 with FIFO eviction (677–680).
- `observationCacheKey(options)` (632–656) includes seed, `includeYesterday`, NAV, `rounds.used/left/max/phase`, and **every transcript entry** (`tick:round:errorCode:toolCalls`), not just its length.
- `cachedObservation` (664–683) returns a cached view only for the same state object identity **and** identical key; any tool mutation replaces `FarmState`, producing a new WeakMap entry. Live caller: `src/farmbench/providers/prompt.ts:374`.
- `get_observation` (`tools/registry/observe.ts#observeToolEntries`) calls `buildObservation` directly, so dispatcher tool reads never touch the cache.
- `lat.md/runner-internals.md#Observation and result caching` documents the same identity + options key and 16-entry cap.

## What works / what is broken

- **Works**: a new state object always gets a new view; transcript content changes invalidate the key; FIFO is bounded. No stale reuse across phases was found.
- **Broken / missing**: cache correctness depends on callers passing a fresh state object. A caller that mutates `FarmState` in place (rather than replacing it) and reuses the same options/transcript would get a stale view. The engine's immutable-state convention (`design-decisions.md#Immutable state`) is the only guard; there is no structural clone check.
- **Fix**: add a cheap state-version stamp (e.g. `state.clock.ticks` plus `stateHash`) to `observationCacheKey`, or expose `cachedObservation` only through a wrapper that asserts state immutability. No change needed for the dispatcher path, which bypasses the cache.
