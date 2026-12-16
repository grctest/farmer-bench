# Stage 7 - Caching

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/observe.ts#cachedObservation` is a `WeakMap` keyed by
  state object identity with a secondary key from `observationCacheKey`
  covering seed, yesterday flag, NAV, `rounds.used/left/max/phase` and the full
  transcript entries (tick, round, error code, tool calls), plus FIFO eviction
  at `OBSERVATION_CACHE_LIMIT` = 16 (`lat.md/runner-internals.md#Observation and
  result caching`).
- Because engine updates spread into new state objects, a changed farm is a new
  key - a cached view cannot mix two states.
- The transcript entries are part of the key, not just their length, so a
  changed tool history invalidates the cache.

## What is broken or missing

- The cache key includes `navCents` but the observation's `finance.navCents` can
  be supplied by the caller (`options.navCents ?? terminalNavCents(...)`,
  observe.ts:4397-4399); a caller that passes different NAV values for the same
  state and transcript gets different entries (correct), but a caller that passes
  the same NAV while other finance fields changed is still keyed by state
  identity (also correct). No stale-reuse path was found.
- Eviction is FIFO, not LRU: a hot entry can be evicted by 16 cold ones. Memo-only, so no correctness impact.

## Fix

- Consider LRU for hit rate; no correctness fix needed.
