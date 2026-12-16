# Observation cache invalidation

## What the design promises

- `lat.md/runner-internals.md#Observation and result caching`: `cachedObservation` reuses one view per state/options pair with bounded eviction; the cache is a `WeakMap` keyed by state object identity with a secondary key covering seed, yesterday flag, NAV, rounds and the full transcript entries.

## What the code does (source-verified)

- `src/farmbench/engine/observe.ts#cachedObservation` (826-841) keys a `WeakMap` by the state object and an inner `Map` by `observationCacheKey`; eviction is FIFO at `OBSERVATION_CACHE_LIMIT` = 16.
- `observationCacheKey` (786-813) includes seed, yesterday flag, system names, NAV, rounds (`used:left:max:phase`) and a transcript key built from every entry's tick, round, error code and tool-call names. A new state object always gets a new outer entry, so two states can never mix.
- `src/farmbench/providers/prompt.ts` has a second body cache (`OBSERVATION_BODY_CACHE`, WeakMap by state) whose key omits `rounds` - see the truncated-observation record F2. This is the one cache-invalidation gap found: same state object, same transcript length, different round counters can reuse a body embedding the old `rounds`.
- `src/farmbench/runner/dispatcher.ts#availableTools` caches tool names per state identity, phase and (under verification) a state hash.

## Verdict

PASS WITH NOTE. The engine observation cache is correctly keyed; the prompt-level body cache key is narrower than the value it caches. Fix is to include `rounds` in that key.
