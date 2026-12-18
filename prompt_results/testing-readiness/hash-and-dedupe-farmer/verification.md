# Verification - hash-and-dedupe farmer

## Verified

- Source read: `engine/facade.ts` (`stateHash`, `snapshot`, `finalizeRun`), `core/canonical.ts`, `persistence/snapshot-storage.ts`, `persistence/run-store.ts` (`commitPhaseImpl`, `appendDayLogImpl`, `appendTranscriptEntriesImpl`), `persistence/migrations.ts`, `persistence/archive.ts`, `season/manifests.ts`, `engine/observe.ts`, `providers/prompt.ts`, `runner/observability.ts`.
- Runtime: `bun /tmp/opencode/probe50b.ts` on seed 1.
  - Same-state re-commit reused the snapshot id and day-log id; in-place mutation created a second snapshot row with a distinct hash.
  - Read-back of the inconsistent mutated state threw `PersistedDataError: INVALID_PERSISTED_DATA`.
  - `cachedObservation` returned the stale view after in-place mutation.
  - Two fresh seed-1 runs matched at open and after one day; snapshot hash matched `stateHash`.
- Runtime: `FARMBENCH_VERIFY_CACHE=1 bun -e ...` - `canonicalHashCached` threw `CanonicalCacheMutationError` after in-place mutation.
- Docs read: `lat.md/persistence.md`, `lat.md/provenance-integrity.md`, `lat.md/runner-internals.md`, `lat.md/design-decisions.md` (relevant sections), root `README.md`.

## Not verified

- Archive write/verify and manifest sealing were **source-verified only**; no archive was built at runtime (cost outside the cheap-probe budget).
- Full-year replay determinism and the replay CLI were **not re-probed**; only two fresh one-day runs were compared.
- The `--seed 1` play loop was not needed for this prompt beyond the direct facade probes.
