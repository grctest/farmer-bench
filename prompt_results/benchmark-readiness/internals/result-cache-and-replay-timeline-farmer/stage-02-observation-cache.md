# Stage 02 — Observation cache

## Promise

`cachedObservation` keys by state identity plus options, evicts FIFO at the limit, and under `FARMBENCH_VERIFY_CACHE` throws on in-place mutation. `NAV_CACHE` is invalidated correctly.

## Observed

`src/farmbench/engine/observe.ts#cachedObservation` uses `OBSERVATION_CACHE` (`WeakMap<FarmState, Map<key, Observation>>`) keyed by state identity with `observationCacheKey` for options and a scalar `observationStateStamp`. `OBSERVATION_CACHE_LIMIT = 16`. `src/farmbench/engine/facade.ts#NAV_CACHE` is a `WeakMap<FarmState, RunNavSnapshot>`.

Probe (`bun /tmp/fbprobes/internals.ts`):
```
cache same identity true
cache new state true
nav cache same true 22151886
```
Calling `cachedObservation` twice on the same state returned the same object; a new state object produced a new observation. `navSnapshot` returned the same cached object for identical state identity. `createRun` states are frozen, so the attempted in-place mutation probe hit `TypeError: Attempted to assign to readonly property` before the cache verifier could be exercised.

## Verdict

**Works by identity; verifier coverage is partial.** The cache never mixes two state objects. Under `FARMBENCH_VERIFY_CACHE` the comparison checks only `tick`, `day`, `phase`, `cashCents`, `finance.cashCents` and `finance.navCents`, not deep fields; since states are frozen this is low-risk but the verification is narrower than the doc implies.

## Fix

No urgent fix. If in-place state mutation is ever permitted, compare a canonical hash of the whole state under verification rather than six scalars.
