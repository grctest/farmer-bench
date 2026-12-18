# 03 - Observation cache invalidation

Prompt requirement: an observation cache must be invalidated when the underlying state changes (`lat.md/runner-internals.md#Observation and result caching`).

## Engine observation cache (source-verified + runtime-probed)

`src/farmbench/engine/observe.ts#cachedObservation` (822-841) stores views in `OBSERVATION_CACHE`, a `WeakMap<FarmState, Map<string, Observation>>` (782). The outer key is state object identity; the inner key is `observationCacheKey` (786-813), which covers seed, yesterday flag, system names, NAV, `rounds.used/left/max/phase` and the full transcript entries (tick, round, error code, tool calls). Eviction is bounded FIFO at `OBSERVATION_CACHE_LIMIT = 16` (783, 835-838).

Because engine updates spread into a new state object, a real mutation gets a new outer key and the cache cannot mix two states. An in-place mutation keeps the same identity: the probe changed `finance.cashCents` in place and `cachedObservation` returned the pre-mutation view (`staleAfterInPlaceMutation: true`). This is the same immutable-caller contract as `canonicalHashCached`, not a production bug on the spread-on-update path.

## Prompt observation-body cache (source-verified)

`src/farmbench/providers/prompt.ts#buildDayPrompt` keeps `OBSERVATION_BODY_CACHE`, keyed by state identity, with a secondary key built at 597-613 from observability, perturbation, `options.transcript?.length`, `session.transcript.length` and (only when `promptContentHash === true`) a canonical hash of the view, perturbation, stance, memory and today's transcript.

The rendered view embeds `rounds` (`src/farmbench/engine/observe.ts`, 4377: `...(options.rounds === undefined ? {} : { rounds: options.rounds })`), but the body-cache key does not include `rounds`. The outer `cachedObservation` key does include it, so the view is correct; the body string can still be reused across two calls with the same state identity and transcript length but different round counters. `promptContentHash` closes the gap when enabled, but it is opt-in.

## Observability transform (source-verified)

`src/farmbench/runner/observability.ts#applyObservability` (185-275) is a pure copy-on-read transform: `full` returns the input unchanged, and every other level builds new objects. It never mutates farm state, and its report key (`observabilityReportKey`, 283-289) is a one-way hash with a fixed domain salt, so the run seed is not exposed. Deterministic noise comes from `canonicalHash` draws (72-80), not from `Math.random`.
