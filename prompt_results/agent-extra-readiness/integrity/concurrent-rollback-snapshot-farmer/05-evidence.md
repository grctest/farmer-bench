# Stage 5 — Evidence

Question: does a fixed-seed probe show restored state equal to pre-batch state except for intentional monotonic counters, with no lost or duplicated transcript lines?

## What works

- The restore logic is deterministic and the seams are explicit, so a probe comparing `session.run.stateHash`, counters, transcripts and grid checksums before and after a forced failure is well-defined.
- Transcript rollback is exact by length truncation, and persistent transcript truncation is bounded by the checkpoint.
- The invariant hub runs on the restored state before the next commit, so a corrupt restore is rejected.

## What is broken or missing

- No such probe was executed here (the Bun runtime is not installed in this environment), and no committed artifact records one.
- Durable ledger/event rows from the failed batch are retained by `truncateRunAfter` while the watermarks reset to 0 (`src/farmbench/persistence/run-store.ts` lines ~1198–1210, documented on `RunStore.truncateRunAfter`), so the store's evidence tables are a superset of the restored state (F3).
- Two provider sessions contending on one run is not a supported configuration: one managed run holds a directory lock (`run-directory.ts#acquireRunLock`) and `ProviderSemaphore` bounds separate attempts per provider; sharing a run store between sessions would let one session's checkpoint truncate the other's committed rows.

## Evidence

- Source-verified: `session-snapshot.ts`; `run-store.ts#truncateRunAfterImpl`; `semaphore.ts`; `run-directory.ts`.
