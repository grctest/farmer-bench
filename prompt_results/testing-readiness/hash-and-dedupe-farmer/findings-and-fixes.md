# Findings and fixes - hash-and-dedupe farmer

Ranked by severity. No guard weakened, no fixture edited, no golden regenerated.

## F1 - MEDIUM: identity-keyed caches return stale values after an in-place mutation

- **Evidence class:** runtime-probed, source-verified.
- **Where:** `src/farmbench/core/canonical.ts#canonicalStringifyCached` (40-47) and the cache-hit branch of `encode` (124-135); `src/farmbench/engine/observe.ts#cachedObservation` (822-841) with `OBSERVATION_CACHE` (782).
- **Observed:** after `o.nested.b = 3`, `canonicalHashCached(o)` returned the pre-mutation digest while `canonicalHash(o)` changed. With `FARMBENCH_VERIFY_CACHE=1` it threw `CanonicalCacheMutationError` (`CANONICAL_CACHE_MUTATION`). `cachedObservation` likewise returned the pre-mutation view after `finance.cashCents` was changed in place.
- **Why it matters:** the engine's spread-on-update discipline keeps these caches correct today, and `stateHash`/the persisted snapshot path are uncached. But the contract is enforced only by convention (and opt-in verification), so one future caller that mutates a cached subtree can silently poison prompt or NAV digests. `finalizeRun` deep-freezes only under the same opt-in flag (`src/farmbench/engine/facade.ts`, 88-93).
- **Fix:** run the canonical-cache verification path in CI (set `FARMBENCH_VERIFY_CACHE=1` in a dedicated test lane), or drop the identity cache for low-traffic call sites and keep it only where immutability is structural. A cheaper guard is to deep-freeze the opening/restored state in development builds, not only under the flag.
- **Regression scenario:** positive - a state updated by a normal tool call yields a new hash and a new observation. Negative - an in-place mutation must throw under verification, never return the old digest.

## F2 - LOW: `lat.md/persistence.md` says `stateHash` uses the cached serializer

- **Evidence class:** source-verified.
- **Where:** `lat.md/persistence.md` line 31 ("`stateHash` delegates to `canonicalHashCached`") versus `src/farmbench/engine/facade.ts#stateHash` (443-445, `canonicalHash`). `lat.md/design-decisions.md#Immutable state` describes the cache contract separately.
- **Why it matters:** the doc tells a reader the scored hash is cached, which is exactly the stale-hash failure mode this prompt probes; it also contradicts `lat.md/provenance-integrity.md#Canonical hashing`, which distinguishes cached and uncached callers.
- **Fix:** change the sentence to "`stateHash` uses uncached `canonicalHash`; the identity-keyed cache in `canonicalHashCached` serves callers that guarantee immutability."

## F3 - LOW: prompt observation-body cache key omits `rounds`

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/providers/prompt.ts#buildDayPrompt`, `observationCacheKey` (597-613), versus `src/farmbench/engine/observe.ts` line 4377 embedding `options.rounds` in the observation. The engine-level key includes rounds (`observe.ts`, 800-810); the prompt-body key does not.
- **Why it matters:** two prompt builds for the same state identity and transcript length but different round counters can reuse an old body, misreporting rounds left. `session.transcript.length` usually changes per round and masks it, and `promptContentHash: true` closes it, but both are incidental.
- **Fix:** add the `rounds.used/left/max/phase` tuple to `observationCacheKey`, or key the body cache on the canonical hash of the rendered view.

## F4 - INFO: stale comment in `exportRunBundle`

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/persistence/archive.ts` (285) says "Values are lazy BunFile blobs", while `collectBundleFiles` (288) materializes bounded file bytes before `Bun.Archive.write`.
- **Why it matters:** comment-only drift; a future reader could reintroduce lazy values and archive empty files (the reason the materialization exists).
- **Fix:** update the comment to say values are materialized bounded bytes.

## Checks that held

- `stateHash` = uncached `canonicalHash`; in-place changes are visible on the scored path.
- Snapshot rows are unique on `(run_id, tick, state_hash)` by SELECT plus a DB unique index; a re-commit returns the existing id.
- Day logs dedupe on `(run_id, day, phase, tick, payload_json)`; ledger and event rows converge through `ON CONFLICT DO NOTHING`.
- A phase commit is one transaction covering day log, snapshot, transcript and grid rows (`commitPhaseImpl`, 1275-1307).
- Read-back rejects an inconsistent in-place state with `INVALID_PERSISTED_DATA`.
- `verifyRunArchive` rebuilds and compares canonical hashes instead of trusting the stored manifest.
- `sealManifestContentHashes` sorts by `runId`, so the seal is order-independent.
- Two fresh runs on seed 1 had equal hashes at open and after one day; `snapshot().stateHash` equals `stateHash(state)`.
