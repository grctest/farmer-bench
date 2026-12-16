# Hash-and-dedupe farmer - testing-readiness record

Prompt: `prompts/testing_prompts/50-hash-and-dedupe-farmer.md`.

Lens: bypass the commit boundary by mutating session state in place, read the hash, then re-commit identical state to create duplicate derived rows. Persona: an AI agent on fixed seed `1`; no live provider was invoked.

**Verdict: PASS WITH NOTES.** The scored state hash is recomputed uncached, and snapshot/day-log/transcript rows are deduplicated by their documented keys. The identity-cached `canonicalHashCached` does return a stale digest after an in-place mutation - a runtime-probed confirmation of a documented caller contract, caught only by the opt-in `FARMBENCH_VERIFY_CACHE=1`.

## Documents

| # | Canonical-state path | Document | Headline |
|---|---|---|---|
| 1 | Recompute on mutation | [01-recompute-on-mutation.md](01-recompute-on-mutation.md) | `stateHash` is uncached; `canonicalHashCached` is stale by design. |
| 2 | Snapshot identity and chain | [02-snapshot-dedupe-and-chain.md](02-snapshot-dedupe-and-chain.md) | `(run_id, tick, state_hash)` reuse; archive rebuilds rather than trusts. |
| 3 | Observation cache invalidation | [03-observation-cache.md](03-observation-cache.md) | Identity-keyed caches with content-rich secondary keys. |

## Evidence labels

- **source-verified** - `src/farmbench/engine/facade.ts`, `core/canonical.ts`, `persistence/snapshot-storage.ts`, `run-store.ts`, `archive.ts`, `season/manifests.ts`, `runner/observability.ts`.
- **runtime-probed** - a `bun -e` probe of `canonicalHashCached` after in-place mutation (see 01).
- **committed-artifact** - `lat.md/persistence.md`, `lat.md/provenance-integrity.md`, `lat.md/runner-internals.md`, `lat.md/design-decisions.md`.

See [findings-and-fixes.md](findings-and-fixes.md).
