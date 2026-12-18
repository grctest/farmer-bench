# Findings and fixes - crash-consistent WAL replay probe

Severity-ranked. No guard weakened, no fixture edited, no source changed.

## F1 - MEDIUM (integrity): transcript rows are not deduplicated on re-commit

- Evidence: runtime-probed (`/tmp/opencode/probe55.ts`) + source-verified.
- Where: `src/farmbench/persistence/run-store.ts#appendTranscriptEntriesImpl`
  (1114-1136) always inserts; the same phase committed twice produced 2
  transcript rows while day log, snapshot and ledger stayed at 1.
- Why it matters: the store's own contract says a reflection resolution or a
  retry may re-commit identical state at the same tick, which is why day logs
  and snapshots dedupe. Transcript rows have no such key, so a re-commit
  duplicates them and inflates derived timeline ids on replay.
- Fix: add a unique key such as `(run_id, tick, phase, round, seq)` (or a row
  hash with `ON CONFLICT DO NOTHING`) and migrate existing stores. Regression:
  commit one phase twice with the same transcript slice, assert one row per
  entry.

## F2 - LOW (contract): durability granularity is the phase, not the Night pass

- Evidence: source-verified.
- Where: `src/farmbench/engine/tick.ts#runTick` mutates in memory;
  `src/farmbench/persistence/run-store.ts#commitPhaseImpl` (1274-1307) persists
  only at the phase boundary; no Night-pass journal exists
  (`lat.md/finance-night.md` describes in-memory ordered passes).
- Why it matters: the prompt's first criterion - a journal entry before a
  Night pass mutates committed state - is not how the system works. Correctness
  is preserved (deterministic re-run), but a crash loses the whole uncommitted
  Night rather than resuming at the interrupted pass.
- Fix: document the phase-granular recovery contract explicitly in
  `lat.md/persistence.md` and `lat.md/finance-night.md`, or add per-pass
  checkpoints if partial-Night recovery is ever required.

## F3 - LOW: the pre-archive WAL checkpoint ignores a busy result

- Evidence: source-verified.
- Where: `src/farmbench/persistence/archive.ts#checkpointSqlite` (116-135)
  executes `PRAGMA wal_checkpoint(TRUNCATE)` through `db.exec` and discards the
  returned `(busy, log, checkpointed)` row; `buildRunArchive` (139-160) then
  hashes the tree while excluding `-wal`/`-shm` as transient.
- Why it matters: if another connection holds a read lock, the checkpoint can
  return busy and committed rows may still live only in the WAL, so the archive
  can be silently incomplete. It still self-verifies against what it contains.
- Fix: query the pragma result and throw (or retry) when `busy != 0`, and
  document that archiving requires a quiescent store.

## F4 - LOW (durability): atomic file write does not fsync the parent directory

- Evidence: source-verified.
- Where: `src/farmbench/persistence/atomic-write.ts#writeFileAtomic` (14-40)
  fsyncs the temp file and renames it, but never fsyncs the containing
  directory.
- Why it matters: on POSIX filesystems a power loss after the rename can lose
  the directory entry even though the file data was synced; the header comment
  promises "durable file writes".
- Fix: after `rename`, open the parent directory and `fsync` it (best effort on
  platforms that allow it), or soften the comment to "atomic replacement".

## F5 - INFO: stale comment in the bundle writer

- Evidence: source-verified.
- Where: `src/farmbench/persistence/archive.ts` (285) says values are lazy
  `BunFile` blobs, while `collectBundleFiles` (445-470) materializes bytes with
  `readFile` precisely because some Bun versions do not stream them.
- Fix: update the comment.
