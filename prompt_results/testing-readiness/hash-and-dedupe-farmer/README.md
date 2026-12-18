# Hash-and-dedupe farmer - testing-readiness record

Prompt: `prompts/testing_prompts/50-hash-and-dedupe-farmer.md`.

Lens: bypass the commit boundary by mutating session state in place, then re-commit the same logical state through normal phase ends. Persona: an AI agent on fixed seed `1`; no live provider was invoked.

**Verdict: PASS WITH NOTES.** The scored/committed paths recompute from current state and deduplicate rows by their documented keys: `stateHash` is uncached, snapshot writes reuse `(run_id, tick, state_hash)`, day logs dedupe on their full row key, and ledger/event rows are content-addressed. Read-time verification also catches an in-place mutation that breaks state invariants. The residual issue is the documented-but-unenforced immutability contract of the identity-keyed caches (`canonicalHashCached`, `cachedObservation`): an in-place mutation returns a stale value unless `FARMBENCH_VERIFY_CACHE=1` is set.

## Documents

| # | Canonical-state path | Document | Headline |
|---|---|---|---|
| 1 | Recompute on mutation | [01-recompute-on-mutation.md](01-recompute-on-mutation.md) | `stateHash` is uncached; the identity-keyed caches go stale after in-place mutation. |
| 2 | Snapshot identity and chain | [02-snapshot-dedupe-and-chain.md](02-snapshot-dedupe-and-chain.md) | Same state reuses the snapshot/day-log row; archives and seals re-derive rather than trust. |
| 3 | Observation cache | [03-observation-cache.md](03-observation-cache.md) | Engine cache keys on state identity plus option content; the prompt body cache key omits `rounds`. |

## Evidence labels

- **source-verified** - `src/farmbench/engine/facade.ts`, `core/canonical.ts`, `persistence/snapshot-storage.ts`, `persistence/run-store.ts`, `persistence/archive.ts`, `season/manifests.ts`, `runner/observability.ts`, `engine/observe.ts`, `providers/prompt.ts`.
- **runtime-probed** - `bun /tmp/opencode/probe50b.ts` (dedupe, read verification, observation cache, determinism) and a `FARMBENCH_VERIFY_CACHE=1` canonical-cache probe.
- **committed-artifact** - `lat.md/persistence.md`, `lat.md/provenance-integrity.md`, `lat.md/runner-internals.md`, `lat.md/design-decisions.md`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
