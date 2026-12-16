# Findings and fixes - hash-and-dedupe farmer

Severity-ranked. No guard weakened, no fixture edited.

## F1 - MEDIUM: `canonicalHashCached` returns a stale digest after in-place mutation (runtime-probed)

- Where: `src/farmbench/core/canonical.ts#canonicalHashCached` / `#canonicalStringifyCached`; verification only under `src/farmbench/core/canonical.ts#isCacheVerificationEnabled`.
- Evidence: probe above - after `o.nested.b = 3`, `canonicalHashCached(o)` returns the pre-mutation digest while `canonicalHash(o)` changes.
- Why it matters: this is the documented immutable-caller contract, but it is enforced by nothing at runtime unless `FARMBENCH_VERIFY_CACHE=1`. Any future caller that mutates a cached subtree silently poisons NAV/prompt digests. The scored path itself is safe because `src/farmbench/engine/facade.ts#stateHash` is uncached.
- Fix: run the canonical-cache verification path in CI/unit tests (set the flag in the test harness), or make `canonicalHashCached` a plain `canonicalHash` for low-traffic call sites while keeping the cache only where immutability is structurally guaranteed.

## F2 - LOW: `lat.md/persistence.md` says `stateHash` uses the cached serializer

- Where: `lat.md/persistence.md` line 31 ("`stateHash` delegates to `canonicalHashCached`") vs `src/farmbench/engine/facade.ts#stateHash` (443-445) and `lat.md/design-decisions.md#Immutable state` (uncached).
- Fix: correct the persistence doc sentence to say `stateHash` uses uncached `canonicalHash`; keep the cache description for read-only paths.

## F3 - LOW: prompt observation-body cache key omits `rounds`

- Where: `src/farmbench/providers/prompt.ts#buildDayPrompt` (`observationCacheKey`, 597-613); the Observation embeds `rounds` (`src/farmbench/engine/observe.ts`, 4376) and the engine cache keys on it.
- Fix: add `rounds` (and any other body-affecting option) to the key, or key on the canonical hash of the rendered view.

## F4 - INFO: stale comment in `exportRunBundle`

- Where: `src/farmbench/persistence/archive.ts` (285) says "Values are lazy BunFile blobs", while `collectBundleFiles` (462-466) materializes bounded bytes precisely because lazy values can archive empty files.
- Fix: update the comment.

## Checks that held

- `stateHash` = uncached `canonicalHash`; in-place mutations are visible on the scored path.
- Snapshot rows are unique on `(run_id, tick, state_hash)`; a re-commit returns the existing id.
- Phase commit is one transaction covering day log, snapshot, transcript and grid rows.
- `verifyRunArchive` rebuilds and compares canonical hashes instead of trusting the stored manifest.
- `sealManifestContentHashes` sorts by `runId`, so the seal is order-independent.
- Ledger/event rows are content-addressed and converge on retry.
