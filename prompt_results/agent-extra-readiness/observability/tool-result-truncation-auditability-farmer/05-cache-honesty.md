# Stage 5 — Cache honesty

## Scope

Do cached observations and read-only projections avoid reintroducing untruncated or stale data afterwards?

## Contract

`lat.md/runner-internals.md#Observation and result caching`: "`cachedObservation` reuses one view per state/options pair with bounded eviction." `lat.md/providers.md#Fidelity and perturbation`: "`applyAgentObservability` projects arbitrary read-tool data through the same policy, applied only to reads by the dispatcher — canonical state is never included or mutated."

## What works

- **Cache key completeness.** `observationCacheKey` (`src/farmbench/engine/observe.ts:1028-1058`) covers every `ObservationOptions` field that changes output: `seed`, `catalog.hash`, `includeYesterday`, `systemNames`, `navCents`, `rounds.used/left/max/phase`, and the full transcript content (tick, round, error code, tool calls).
- **State identity keying.** `OBSERVATION_CACHE` is a `WeakMap<FarmState, Map<string, Observation>>` (`observe.ts:1024`), so a new state object (any mutation) gets a fresh entry; `probe-05` confirms same state/options returns the same object, a changed option creates a new entry, and a new state creates a new entry.
- **Observability is applied downstream of the cache.** `buildDayPrompt` calls `cachedObservation` on the raw view and then `applyObservability` (`providers/prompt.ts:537-553`); `observationWithSessionContext` applies `applyObservability`/`applyAgentObservability` to read-only tool data *before* `boundToolResultData` (`dispatcher-transcript.ts:339-371`, `dispatcher.ts:1086-1092`). `probe-05` confirms the same raw cache object yields different payloads for `full` vs `noisy`.
- **Idempotent replay cannot resurrect raw data.** `invokeToolDispatch` stores the *bounded* final envelope in `session.idempotency` (`dispatcher.ts:1114`) and returns cached envelopes on replay; `probe-05` confirms identical replay and no unbounded payload.
- **Delta mode does not leak raw state.** `LAST_PROJECTED_OBSERVATION` (`dispatcher-transcript.ts:316`) stores the projected (not the bounded) view in a session-scoped `WeakMap`; the returned delta is re-bounded after projection. `probe-05` shows a delta after a full read contains only the delta keys (`fromTick`, `toTick`, day/phase/date) and no raw bulk.
- **Transcript does not store result data.** `recordTranscriptEntry` records only tick/phase/round/toolCalls/errorCode/deltas (`dispatcher-transcript.ts:374-385`, `observe.ts:3064`), so raw payloads are not remembered.
- **A mutation is re-read, not cached.** `probe-05` confirms a state mutation (end_phase) is reflected on the next read.

## What is broken or missing for an AI agent

- **The projection order is correct, but the bound is applied after observability; observability output is not size-accounted separately.** `applyAgentObservability` (`observability.ts:434`) can add `notes`, `reportKey` and omitted-count metadata; those are included in the estimated size by the later `boundToolResultData`. No defect, but the observable-size contract is only enforced at the final step.
- **The bounded payload is still untruncated at the cache layer, then cut downstream.** `probe-08` confirms a cached raw observation (~100 KB) returned by `get_observation` is not re-read stale, but its model-facing projection is cut to 2,000 chars with no cache-independent truncation metadata. That is a projection-truncation issue (F2), not staleness.
- **`get_observation` does not use `cachedObservation`.** The handler (`src/farmbench/tools/registry/observe.ts:328`) calls `buildObservation` directly, so the tool path always recomputes. This is safe for freshness (never stale) but means the observation cache only amortizes the prompt path; the audit's "cached observation" story does not protect the tool read.
- **Prompt body cache key omits content when `promptContentHash` is false (low).** `OBSERVATION_BODY_CACHE` in `buildDayPrompt` (`prompt.ts:505,610-635`) keys on `observability`, `perturbation`, `options.transcript?.length`, `session.transcript.length` — lengths, not content. A caller that swaps same-length transcript entries for the same state (or a transcript that trims at `MAX_TRANSCRIPT_ENTRIES = 5,000` while keeping its length) could receive a stale rendered body. In normal append-only sessions the length grows with each call, so this is a latent edge case rather than an observed stale read.
- **The digest has no persisted counterpart**, so "cache honesty" ends when the process does (F7, detailed in Stage 3): the bounded envelope's digest cannot be checked against a persisted original later.

## How to fix

- Keep the current key set; add a content hash of the transcript to the prompt body cache key (or set `promptContentHash` for cached bodies) to close the same-length edge case.
- Route the model-facing projection through the same bounded envelope helper (F2/F3) so the cached observation cannot be reintroduced in raw form at the provider boundary.
- Persist `{digest, bytes, limit}` on the transcript entry (F7) so the bound can be audited after the cache/session is gone.

## Evidence

- `probe-05-cache-honesty.seed1.ts` / `.out` — cache identity, observability ordering, idempotent replay, delta, mutation visibility.
- `probe-08-natural-read-cut.seed1.ts` / `.out` — projection cut of the cached read.
- Source: `observe.ts:1024-1089`, `observe.ts:6598-6675`, `dispatcher-transcript.ts:316-371`, `dispatcher.ts:1086-1114`, `prompt.ts:505-640`.

