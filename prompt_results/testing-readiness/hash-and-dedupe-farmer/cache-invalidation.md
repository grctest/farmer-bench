# Path 4 — Cache invalidation

**Verdict: GAP. The observation cache is keyed by state object identity, so an in-place mutation of the same object returns a stale view.**

## Intent

`lat.md/runner-internals.md#Observation and result caching` (lines 87-93) says `cachedObservation` reuses one view per state/options pair with bounded eviction, and that "a new state object always gets a new entry, so a cached view can never mix two states". The prompt's check 4 requires that an observation cache be invalidated when the underlying state changes, and cites `src/farmbench/runner/observability.ts`.

## Reality (source-verified)

- `src/farmbench/engine/observe.ts:664-683` (`cachedObservation`): `OBSERVATION_CACHE.get(state)` is a `WeakMap` keyed by the **state object reference**. A mutation in place keeps that reference, so `cache.get(key)` at `:674` returns the previously built observation.
- `src/farmbench/engine/observe.ts:632-656` (`observationCacheKey`) includes seed, yesterday flag, NAV, rounds and the full transcript entries, but **no state digest**. If an in-place mutation does not change those options (e.g. caller does not pass a new `navCents`, transcript unchanged), the secondary key is identical.
- `src/farmbench/engine/observe.ts:676-682` only rebuilds when the key is absent or evicted (FIFO at `OBSERVATION_CACHE_LIMIT`). There is no state-hash comparison in the cache path.
- `src/farmbench/runner/observability.ts` (the file cited by the prompt) has no cache: it defines `applyObservability` at `:185` and seed-addressed fidelity transforms (`:72-178`). It cannot invalidate an observation cache.
- Contrast with the hash path: `facade.ts:397-399` + `canonical.ts:53-55` recompute on mutation, so `stateHash` is fresh while `cachedObservation` is stale for the same mutated object. `lat.md/runner-internals.md:93` claims safety that holds only for *new* objects, which is why this is a partial/gap rather than a clean pass.

## Observed effect

Under the prompt's exact tactic — mutate a persisted field directly in the in-memory session, then read an observation — the cached view can still show the pre-mutation field values. The hash read would show the new state. This divergence is recorded as a finding, not hidden. **Source-verified only; no dispatcher probe was executed.**

## Classification

| Check | Class |
|---|---|
| Cache invalidation on new state object | guarded |
| Cache invalidation on in-place state mutation | unguarded (gap) |
| Prompt's cited file (`runner/observability.ts`) owns cache | stale citation — file is a fidelity transform module |

**Runtime probe:** not run.
