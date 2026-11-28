# Cache invalidation — hash-and-dedupe farmer

审计路径 4: an observation cache must be invalidated when the underlying state changes.

## Intent (lat.md)

`lat.md/runner-internals.md#Observation and result caching` claims a cached view can never mix two states through its identity key. The prompt's tactic mutates a persisted field on the *same* object, which the identity key does not distinguish.

## Current source

- `src/farmbench/engine/observe.ts:637-639` — `OBSERVATION_CACHE` is `WeakMap<FarmState, Map<string, Observation>>` with `OBSERVATION_CACHE_LIMIT = 16`.
- `src/farmbench/engine/observe.ts:642-666` — `observationCacheKey(options)` hashes only options (seed, `includeYesterday`, `navCents`, rounds, transcript entries). **No state digest is included.**
- `src/farmbench/engine/observe.ts:674-693` — `cachedObservation` looks up `OBSERVATION_CACHE.get(state)` and returns `cache.get(key)` when present; a new object identity is required to get a fresh view.
- The prompt's section 4 citation `src/farmbench/runner/observability.ts` is stale: that module is fidelity transforms (`applyObservability`), not caching. The real cache is `engine/observe.ts`, correctly cited by `lat.md/runner-internals.md#Observation and result caching`. **The prompt file is an input and was not edited.**

## Observed state / rejection codes / score effect

- **runtime-probed (seed 1):** `cachedObservation(state,{seed:'1'})` before mutation had `cashCents: 10,000,000`; after `state.finance.cashCents += 12345`, calling `cachedObservation(state,{seed:'1'})` returned the **same object** with `cashCents: 10,000,000` while `state.finance.cashCents` was `10,012,345`. Check 4 fails on the exact tactic.
- **source-verified:** no `invalidateObservationCache` export exists; no call site bumps the cache on mutation.
- **Rejection codes:** none — a stale observation is returned silently.
- **Score effect:** an agent reading `cashCents`/NAV from the observation after an uncommitted in-place edit sees the pre-mutation value; decisions can be based on stale economics.

## Verdict

**FAIL — finding F-2 (HIGH).** The identity-keyed cache cannot see in-place mutation. The prior audit already flagged this; it is unchanged in current source (the recent `observe.ts` edits added capabilities/lineage/trafficable stamps but did not touch the cache).

## Fix (proposal only)

Add `stateHash(state)` (or a caller-supplied precomputed digest) to `src/farmbench/engine/observe.ts#observationCacheKey`, with an optional argument so callers that already hold a hash avoid recomputation; or export `invalidateObservationCache(state)` and call it from the facade's in-place mutation seams. Add a regression that mutates a field on the same state object and asserts the second `cachedObservation` reflects it. Preserve the bounded FIFO eviction. Separately, update `testing_prompts/50-hash-and-dedupe-farmer.md` section 4 to cite `engine/observe.ts#cachedObservation` (prompt not edited by this audit).

**Evidence:** runtime-probed + source-verified.
