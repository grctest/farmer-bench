# Findings and fixes - crash-consistent WAL replay probe

Severity-ranked. No guard weakened, no fixture edited.

## F1 - MEDIUM: durability granularity is the phase, not the Night pass

- Where: `src/farmbench/engine/tick.ts#runTick` (in-memory), `src/farmbench/persistence/run-store.ts#commitPhaseImpl` (1274-1306).
- Why it matters: the probe's first criterion - "the Night pass writes a recoverable journal entry before it mutates committed state" - is not how the system works. Night subsystems mutate in-memory state and nothing is durable until the phase commits. That is safe for exactly-once (a crash re-runs the whole Night deterministically), but a crash loses the entire Night's progress, not just the interrupted pass, and there is no per-pass resume point.
- Fix: document the phase-granular recovery contract in `lat.md/persistence.md` (and `lat.md/finance-night.md`), or add a per-pass checkpoint if partial-Night recovery is ever required.

## F2 - MEDIUM: transcript rows are appended without a dedupe key

- Where: `src/farmbench/persistence/run-store.ts#appendTranscriptEntriesImpl` (1114-1135) vs the deduped day log (`appendDayLogImpl`) and snapshot (`writeSnapshotImpl`).
- Why it matters: a re-commit of the same transcript slice after a crash between the SQLite commit and the in-memory `persistedTranscriptLength` update would duplicate transcript rows and derived timeline ids. Ledger/event rows are protected by watermarks and content addressing; transcript is not.
- Fix: add a unique key such as `(run_id, tick, phase, round, seq)` or content-address transcript rows with `DO NOTHING` on conflict.

## F3 - LOW: the pre-archive WAL checkpoint ignores a busy result

- Where: `src/farmbench/persistence/archive.ts#checkpointSqlite` (116-135).
- Why it matters: `PRAGMA wal_checkpoint(TRUNCATE)` returns a busy indicator; ignoring it while excluding `run.sqlite-wal` from the archive can produce an archive missing committed rows. The archive still self-verifies against what it contains.
- Fix: inspect the returned row and throw (or retry) when the checkpoint did not complete, and document that archiving requires a quiescent store.

## F4 - INFO: stale comment on bundle values

- Where: `src/farmbench/persistence/archive.ts` (285) says values are lazy `BunFile` blobs; `collectBundleFiles` (462-466) materializes bytes to avoid empty archived files.
- Fix: update the comment.

## Checks that held

- One transaction per phase covers day log, snapshot, transcript and grid rows; WAL + `synchronous = FULL`.
- Snapshot rows dedupe on `(run_id, tick, state_hash)`; day logs dedupe on their payload.
- Ledger/event rows are content-addressed and converge on retry; reads verify row hashes.
- `verifyRunManifest` and `verifyRunArchive` recompute hashes rather than trusting stored flags.
- A fresh run on the same seed reproduces the recovered state, because the engine is deterministic.
