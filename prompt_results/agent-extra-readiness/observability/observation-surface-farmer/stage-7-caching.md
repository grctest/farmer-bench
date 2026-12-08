# Stage 7: Caching

Does `cachedObservation` return a fresh slice each phase, or can a stale snapshot hide a changed decision?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| cache keyed by state identity | Pass | `WeakMap<FarmState, ...>` `observe.ts:699` | source-verified |
| secondary key covers options | Partial | `observationCacheKey` `observe.ts:703-730` (seed, yesterday, systems, nav, rounds, transcript entries by tick/round/errorCode/toolCalls - `phase`/`promptFingerprint` omitted, NEW-01) | source-verified |
| bounded eviction | Pass | `OBSERVATION_CACHE_LIMIT = 16`, FIFO `observe.ts:700,751-755` | source-verified |
| live caller | Pass | `providers/prompt.ts:518` | source-verified |
| stale reuse across a mutation | Cannot occur if callers replace state | engine contract returns replacement `FarmState` (`lat.md/tools.md` Dispatcher sessions) | source-verified (contract) |
| full 365-day freshness | Not re-probed | runtime | runtime |

## Stage trace

- Tool/schema: `cachedObservation(state, options)` (`observe.ts:738`).
- Handler: returns cached or `buildObservation` (`observe.ts:749-756`).
- Engine mutation: none.
- Scheduler/Night caller: provider prompt loop per round (`prompt.ts:518`).
- Persisted state/invariants: cache is in-memory only, never persisted.
- Observation/alert: a cached view is tied to one state object and one options key.
- Ledger/NAV: `navCents` is part of the key when supplied.

Note: `get_observation` calls `buildObservation` directly (`tools/registry/observe.ts:337`), not the cache; correctness is unaffected because the cache is only an optimisation on the prompt path.

**Stage verdict: fully functional (source-verified; long-run freshness not re-probed).**
