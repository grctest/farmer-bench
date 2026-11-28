# Stage 7 — Caching

**Status: WORKS.** No stale cross-phase reuse found.
*Evidence: source-verified + committed-artifact.*

`src/farmbench/engine/observe.ts#cachedObservation` (674-686) reuses a view per
state/options pair. `lat.md/runner-internals.md#Observation and result caching` states the
cache is a `WeakMap` keyed by state object identity with a secondary `observationCacheKey`
covering seed, yesterday flag, NAV, rounds and full transcript entries, evicted FIFO at
`OBSERVATION_CACHE_LIMIT = 16`. A fresh state object always yields a fresh entry.
`buildObservation` itself is called directly by `get_observation`, so reads are fresh.
(committed-artifact + source-verified.)

No defect at this stage.
