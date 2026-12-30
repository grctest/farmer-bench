# Path 3 — Observation cache invalidation

## Scope

An observation cache must be invalidated when the underlying state changes.

## Design basis

- `lat.md/runner-internals.md#Observation and result caching` — `cachedObservation` is a
  `WeakMap` keyed by state object identity, with a secondary key from
  `observationCacheKey` (seed, catalog hash, yesterday flag, NAV, rounds, transcript) and
  FIFO eviction at `OBSERVATION_CACHE_LIMIT = 16`. "A new state object always gets a new
  entry, so a cached view can never mix two states."
- `lat.md/design-decisions.md#Immutable state` — the engine relies on immutable state
  replacement (spread into new objects) for identity-keyed caches.

## Source anchors (`source-verified`)

- `src/farmbench/engine/observe.ts#cachedObservation` (line 1067): looks up
  `OBSERVATION_CACHE.get(state)` by state identity; returns the cached entry when the
  options key matches; otherwise builds and inserts.
- `src/farmbench/engine/observe.ts#observationCacheKey` (line 1028): includes the full
  transcript entries (not only length), seed, catalog hash, yesterday flag, systems, NAV,
  rounds.
- `src/farmbench/engine/observe.ts#OBSERVATION_CACHE` (line 1024) and
  `OBSERVATION_CACHE_LIMIT` (line 1025).
- `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` (line 336)
  stores the last projected view in `LAST_PROJECTED_OBSERVATION` (line 319), a per-session
  `WeakMap` used for `mode: 'delta'`.
- `src/farmbench/runner/observability.ts#applyAgentObservability` (line 434): stateless
  projection; it holds no cache. The prompt's reference to `observability.ts` is therefore
  a documentation pointer — the live caches are in `observe.ts` and `dispatcher-transcript.ts`.
- `src/farmbench/engine/facade.ts#navSnapshot` (line 409): `NAV_CACHE` (line 44) is another
  identity-keyed cache with the same immutability assumption; under
  `FARMBENCH_VERIFY_CACHE=1` it re-hashes and raises `CanonicalCacheMutationError`.

## Observed state changes (`runtime-probed`, seed 1)

| Operation | Observation / NAV result |
|---|---|
| `cachedObservation(state)` before in-place edit | cash `10000000` |
| In-place `state.finance.cashCents += 1` | state live cash `10000001`, same state identity |
| `cachedObservation(state)` after in-place edit | same object returned; cached cash still `10000000` (stale) |
| `snapshot(run)` after in-place edit | `stateHash` changed (`7262b8c3…`), `navCents` stayed `22137700` (stale) |
| Immutable replacement `{...state, finance:{...state.finance, cashCents:555}}` | `cachedObservation` returned a distinct object showing cash `555` (fresh) |
| `FARMBENCH_VERIFY_CACHE=1` + in-place edit | state deep-frozen; write threw `TypeError`; cache verification raises `CanonicalCacheMutationError` on a cached subtree mismatch |

## Rejection codes

- `CanonicalCacheMutationError` (`CANONICAL_CACHE_MUTATION`) — thrown only when
  `FARMBENCH_VERIFY_CACHE=1`; not raised for the observation cache at all.
- No `PersistedDataError` or tool envelope code is produced by a stale observation; the
  cached view is returned silently.

## Score effects

None directly: observations are read-only projections. The stale view could mislead an
agent (reporting pre-mutation cash/NAV), which is the behavioural risk; scoring is unchanged.

## Verdict for this path

- Immutable state replacement (`state` spread into a new object — the engine's normal
  update discipline): **pass** — the cache is keyed by identity, so new state ⇒ fresh view.
- In-place mutation of the same state object: **finding F-02** — observation and NAV caches
  are not invalidated, and the observation cache has no verification flag equivalent to
  `FARMBENCH_VERIFY_CACHE`.

