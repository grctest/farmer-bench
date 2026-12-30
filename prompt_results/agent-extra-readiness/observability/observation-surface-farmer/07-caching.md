# 07 — Caching

## Contract

`lat.md/runner-internals.md#Observation and result caching` says
`cachedObservation` reuses one view per state/options pair with bounded
eviction; the cache is a `WeakMap` keyed by state object identity with a
secondary key from `observationCacheKey` covering seed, yesterday flag, NAV,
`rounds.used/left/max/phase` and the full transcript entries (tick, round,
error code, tool calls); a new state object always gets a new entry; eviction is
FIFO at `OBSERVATION_CACHE_LIMIT = 16`.

## What works

- `src/farmbench/engine/observe.ts#cachedObservation` is a `WeakMap<FarmState,
  Map<string, Observation>>` with `OBSERVATION_CACHE_LIMIT = 16`.
- `observationCacheKey` includes: seed, catalog hash, `includeYesterday`,
  `systemNames`, `navCents`, `rounds.used/left/max/phase`, and every transcript
  entry's tick/round/errorCode/toolCalls.
- A new state object gets a fresh view: probe 04 shows `day1: 1` for state 1
  and `day: 2` for a new state object with a changed clock, and the same state
  + same options returns the identical object (`obs1 === sameAgain`).
- The live dispatcher replaces the state object on every mutation: probe 04
  shows `stateObjectReplaced: true` after `husbandry_task`, so the identity
  cache cannot serve a pre-mutation snapshot in the real loop.
- Across phases the observation refreshes: probe 05 records a different
  observation hash on every phase transition
  (`7377d3…` → `2a6299…` → `b32e11…` → `c16ee8…` → `3a20d1…`).
- `cachedObservation` has a live caller: `src/farmbench/providers/prompt.ts:537`
  (`buildDayPrompt`). `observationCacheKey` is called only by
  `cachedObservation`. `get_observation` deliberately calls `buildObservation`
  directly (`src/farmbench/tools/registry/observe.ts:335`), so tool reads are
  always uncached and fresh.

## What is broken or missing for an AI agent

1. **Cache key omits transcript fields the observation actually exposes
   (F-07, Low).** `TranscriptObservation`
   (`src/farmbench/engine/observe.ts:3064`) carries `phase`,
   `promptFingerprint` and `deltas`, and `activity.transcript` returns them
   verbatim (`src/farmbench/engine/observe-views.ts:7836`). `observationCacheKey`
   hashes only `tick`, `round`, `errorCode` and `toolCalls`. Probe 07 passes two
   transcripts with the same tick/round/toolCalls/errorCode but different
   `phase`/`promptFingerprint`/`deltas` and gets `sameRef: true` — the second
   call returns the first transcript. In the normal append-only session loop
   this collision is unlikely, but the cache contract is weaker than the
   exposed entry shape.
2. **Identity-keyed cache is stale under in-place mutation (F-08, Low).**
   Probe 04 mutates `clock.day` on the same object and `cachedObservation`
   returns the old day (`imported sameRef: true`). The live dispatcher always
   replaces state (`probe-04`), so this is a latent hazard for any future caller
   that mutates in place rather than a current user-visible defect, but it
   means `cachedObservation` relies on an unenforced immutability invariant.
3. **Two observation shapes.** The cache is only used by the prompt path, not
   by `get_observation`, which is good for freshness but means the cached and
   uncached views can differ in `transcript`/`navCents` options (see 01).
   There is no single "agent-visible slice" identity shared between them.

## How to fix

- Include every exposed transcript field in the key (or hash the whole
  transcript entry):
  ```ts
  `${entry.tick}:${entry.phase}:${entry.round}:${entry.errorCode ?? ''}:${entry.promptFingerprint ?? ''}:${entry.toolCalls.join(',')}:${canonicalHash(entry.deltas ?? null)}`
  ```
- Either enforce immutability (freeze state / clone on write) or add a
  cheap state-content revision stamp to the cache key so in-place mutation
  invalidates the entry.
- Make `get_observation` and `buildDayPrompt` share one options builder so
  the cache key and the tool path cannot drift.

## Evidence

| Claim | Evidence |
|---|---|
| New state object gets fresh observation; same state/options is stable | `probes/probe-04-observation-cache.seed1.out` |
| Live dispatcher replaces state object | `probes/probe-04-observation-cache.seed1.out` (`stateObjectReplaced: true`) |
| Phase transitions produce new observation hashes | `probes/probe-05-phase-loop.seed1.out` |
| Cache-key collision on phase/promptFingerprint/deltas | `probes/probe-07-cache-key-transcript-gap.seed1.out` |
| Source | `src/farmbench/engine/observe.ts#cachedObservation`, `#observationCacheKey`, `#OBSERVATION_CACHE_LIMIT`; `src/farmbench/providers/prompt.ts:537`; `src/farmbench/tools/registry/observe.ts:335` |

Evidence classes: `source-verified` + `runtime-probed`.

