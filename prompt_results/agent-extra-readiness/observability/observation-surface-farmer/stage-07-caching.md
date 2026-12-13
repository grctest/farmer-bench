# Stage 7 - Caching

## Contract

`lat.md/runner-internals.md#Observation and result caching`: the observation
cache is a `WeakMap` keyed by state identity with a secondary key covering
seed, yesterday flag, NAV, rounds and the full transcript entries (tick,
round, error code, tool calls), with FIFO eviction at 16; a new state object
always gets a new entry so a cached view can never mix two states.

## What works (source-verified)

- `src/farmbench/engine/observe.ts#cachedObservation` (lines 741-760) keys
  `OBSERVATION_CACHE` by `FarmState` object identity (line 702) and evicts FIFO
  at `OBSERVATION_CACHE_LIMIT = 16` (lines 703, 754-757).
- `observationCacheKey` (lines 706-733) covers every field of
  `ObservationOptions` (`observe.ts:2886-2902`): seed, includeYesterday,
  systemNames, navCents, rounds (used/left/max/phase) and the transcript
  content. Because state is immutable by contract
  (`lat.md/design-decisions.md#Immutable state`), any mutation produces a new
  identity and therefore a new cache entry.
- No in-place mutation of the main state arrays was found
  (`state.workOrders|notices|inventory|scheduled|livestock|fields|apiary|events|obligations`
  `.push/splice/pop/shift/sort`), so the identity assumption is not violated by
  a known writer.
- The prompt-level `OBSERVATION_BODY_CACHE`
  (`src/farmbench/providers/prompt.ts`, lines 483-484) is also identity-keyed
  by state, so a new state never reuses an old serialized body.

## What is broken or missing

- **F-06 (Medium) - transcript key is narrower than the projected entry.**
  `TranscriptObservation` (`observe.ts`, lines 1798-1805) carries `phase` and
  `promptFingerprint` in addition to `tick`, `round`, `toolCalls` and
  `errorCode`; `activity.transcript` copies the whole entry
  (`observe-views.ts`, lines 4615-4625). `observationCacheKey`
  (`observe.ts:711-719`) hashes only `tick:round:errorCode:toolCalls`, so two
  caller-supplied transcripts that differ only in `phase` or
  `promptFingerprint` return the first cached view. The docs' phrase "full
  transcript entries" is therefore not true of the implementation.
- **F-07 (Medium) - the prompt body cache keys on lengths, not content, and
  omits `rounds`.** `providers/prompt.ts` lines 589-605 build the body cache key
  from `observability`, `perturbation`, `options.transcript?.length`,
  `session.transcript.length` and (only when `promptContentHash === true`) a
  content hash. The cached body is the JSON of an observation that includes the
  `rounds` budget (`observe.ts:3678`). A round that consumes budget without
  appending a transcript entry (for example a no-tool-call response, or a
  reflection round) reuses the previous body and shows stale `rounds`/other
  view content. The same key also ignores `navCents` and the `round` number,
  which are protected only indirectly by state identity and the separate header
  line.

## Evidence

| Claim | Source |
| --- | --- |
| WeakMap + FIFO 16 | `observe.ts:702-703,741-760` |
| Options fully keyed | `observe.ts:706-733,2886-2902` |
| Entry has extra fields | `observe.ts:1798-1805`; `observe-views.ts:4615-4625` |
| Body cache length key | `providers/prompt.ts:483-484,589-605` |
| Rounds in body | `observe.ts:3678` |

Stale-view reproduction: **not re-probed** (unit `observe-cache.test.ts` exists
but was not run).
