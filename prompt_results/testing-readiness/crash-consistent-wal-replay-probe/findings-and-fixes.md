# Findings and fixes

Ranked by severity. Counts: **Critical 0, High 0, Medium 4, Low 5.**

All findings are `source-verified`; no runtime probe was run (RULES: source-only
audit). Regression scenarios are described, not executed.

---

## MED-1: No per-Night-pass write-ahead intent journal; the phase commit is the only durability boundary

- Severity: Medium
- Evidence class: source-verified
- File/symbol:
  `src/farmbench/engine/finance-system.ts#createFinanceSystem:142-208`;
  `src/farmbench/runner/phase-advance.ts#advanceSessionPhase:109-176`;
  `src/farmbench/runner/session-commit.ts#commitSessionPhase:84-117`;
  `src/farmbench/persistence/run-store.ts#commitPhaseImpl:1179-1211`;
  `src/farmbench/persistence/migrations.ts#MIGRATIONS:12-205`
- Why: the Night is a pure in-memory fold of ~20 passes; the first durable write is the single phase-commit transaction *after* the whole fold. There is no intent row written before the fold and no replay of pending intents on reopen. A kill mid-fold discards the pass and recomputes it from the last snapshot. That is crash-consistent, but it is not the journal-replay behaviour the probe premise describes, and no exactly-once guarantee exists for any effect that would live outside `FarmState` (there is none today; provider turns are telemetry, see LOW-5).
- Exact fix: either (a) document explicitly in `lat.md/persistence.md` and `lat.md/finance-night.md` that the SQLite phase commit is the durability boundary and Night passes are idempotently recomputed; or (b) add `night_pass_intent(run_id, tick, pass_id, status)` written before the fold, marked `done` in the same transaction as the postings, and replayed on open only for `pending` rows.
- Positive regression scenario: kill between two Night passes, reopen, resume; ledger posting ids and terminal NAV equal an uninterrupted run.
- Negative regression scenario (if a journal is added): kill after intent-write but before postings; the pass must replay exactly once - posting count equals the uninterrupted run.

---

## MED-2: Replay-resume equality compares two different hash families, is vacuous by default, and ignores rejected phases

- Severity: Medium
- Evidence class: source-verified
- File/symbol:
  `src/farmbench/cli/commands/replay.ts#runReplayResume:189-287` (loop 241-248, hashes 249-252, strict exit 274);
  `src/farmbench/engine/facade.ts#stateHash:447-449`;
  `src/farmbench/core/canonical.ts#canonicalHash:56-64` and `#sha256HexUtf8:79-81`;
  `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl:62-107` (hash 72-73) and `#parseSnapshotRow:328-350`;
  `src/farmbench/persistence/run-store.ts#readSnapshotStates:592-617`
- Why: `resumedStateHash` is `stateHash()` = domain-prefixed `canonicalHash`; `uninterruptedStateHash` is the snapshot's stored `state_hash` = bare `sha256HexUtf8(canonicalStringify(state))`. Whenever `--until-day` selects a target the two can never be equal, so `--strict` always exits 1 and a non-strict run always prints `equal: false`. Without `--until-day`, `targetTick` equals the current tick, the loop does not run and the comparison is a state against itself (vacuous pass). The loop also discards every `end_phase` envelope, so a rejected phase spins to the 100,000 guard.
- Exact fix: compare like with like - either use `canonicalHash` on the snapshot state (`target.state`) or expose the stored hash through `parseSnapshotRow` for the session state; check each `invokeTool` result and break/report on `!ok`; require `--until-day` (or a from-tick) for `--resume` to be meaningful.
- Positive regression scenario: resume from a snapshot at day N with `--until-day N+10`; the resumed and uninterrupted state hashes are equal and exit is 0.
- Negative regression scenario: inject a one-cent divergence; `--strict` exits 1 and names the mismatch.

---

## MED-3: `--resume` re-executes an attempt against an existing run directory; `createRun` is not idempotent, so a killed attempt is stranded

- Severity: Medium
- Evidence class: source-verified
- File/symbol:
  `src/farmbench/season/attempt.ts:436-449` (`createManagedRun`);
  `src/farmbench/persistence/run-store.ts#createRun:328-347` (unconditional `INSERT INTO run_meta`);
  `src/farmbench/season/orchestration.ts:204-211` and `312-323` (resume only terminal manifests);
  `src/farmbench/season/progress.ts#readResumableManifests:111-175`
- Why: a process kill leaves the progress record at `started` and the run directory with `run_meta` already inserted. On `--resume` the attempt is not in the resumed map, is executed again with the same declared `runId`, and `store.createRun` hits the `run_meta` primary key. The error is recorded as a `harness_error` failure, so the attempt can never succeed afterwards even though every committed phase is intact.
- Exact fix: make managed-run creation resumable - if `run_meta` already exists for the run id, reopen it after verifying seed/catalog hash and continue from `readLatestSnapshot` (and reconcile the in-flight `inference_request`); or delete/quarantine the partial run directory before re-execution, recording that in progress evidence.
- Positive regression scenario: kill an attempt mid-run, `--resume`; the attempt continues from its last snapshot and its final manifest matches a clean run.
- Negative regression scenario: a run directory whose catalog hash differs from the resumed attempt must be refused with a typed error, not silently reused.

---

## MED-4: A torn final line in the season progress journal aborts `--resume`

- Severity: Medium
- Evidence class: source-verified
- File/symbol:
  `src/farmbench/season/progress.ts#appendSeasonProgress:48-63`;
  `#readSeasonProgress:66-104`;
  `src/farmbench/season/orchestration.ts:204-211`
- Why: the journal is appended and fsynced per record but has no framing or trailing-partial tolerance. A power loss can leave a prefix of the last line; `readSeasonProgress` throws `SyntaxError` on it, and `orchestrateSeason` does not catch that, so `--resume` fails entirely instead of ignoring the incomplete record. The directory is not fsynced, so a freshly created journal may also disappear (benign - the attempt re-runs).
- Exact fix: in `readSeasonProgress`, treat a malformed *final* line as an incomplete append (skip it, and optionally truncate it); keep throwing for malformed interior lines. Also fsync the directory after creating the file.
- Positive regression scenario: append a valid record, then a partial half-line; `--resume` reads the valid records and proceeds.
- Negative regression scenario: a malformed interior line still fails closed with the line number.

---

## LOW-1: Atomic file writes never fsync the parent directory

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/persistence/atomic-write.ts#writeFileAtomic:14-40` (fsync 23, rename 26); `#writeFileAtomicExclusive:47-86` (fsync 56, link 60)
- Why: the temp file is fsynced and renamed/linked, but the containing directory entry is not fsynced. On power loss the rename may not be durable, so a manifest or `archive.json` can revert to the previous file or vanish even though its bytes were synced. `lat.md/persistence-formats.md` (Atomic writes) claims crash safety for the artifact.
- Exact fix: after `rename`/`link`, open the parent directory read-only and `fsync` it (best effort where directory fsync is unsupported), then close.
- Positive regression scenario: simulated crash after rename but before directory fsync recovers the old complete file or the new complete file, never a truncated one.
- Negative regression scenario: a normal write returns and the destination holds the new bytes.

---

## LOW-2: `wal_checkpoint(TRUNCATE)` result ignored; a busy checkpoint archives a tree missing committed WAL rows, and verification writes to the database

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/persistence/archive.ts#checkpointSqlite:114-133` (checkpoint at 127); `#buildRunArchive:137-158`; `#verifyRunArchiveManifest:226-247`; `src/farmbench/cli/commands/run.ts#persistScoredRun:149-151` (archive while the store handle is open); `src/farmbench/cli/commands/archive-run.ts:17-32` (read-only store, no run lock, then writes manifest/archive)
- Why: `exec` discards the checkpoint row, so a `busy` checkpoint leaves committed rows in `run.sqlite-wal`, which the archive excludes as transient. The archive then hashes an incomplete tree and still verifies against itself (`verifyRunArchive` rebuilds from the same tree). `verifyRunArchiveManifest` also performs this write-checkpoint, so verifying a read-only copy fails and verification mutates the artifact.
- Exact fix: read the checkpoint result and fail (or retry under the run lock) when `busy !== 0`; take the run lock for archive/verify; split verification into a read-only path that hashes `run.sqlite` plus its WAL (or requires a quiescent store) instead of checkpointing.
- Positive regression scenario: with a concurrent reader holding a read transaction, archiving either waits or fails loudly; it never produces a bundle missing committed rows.
- Negative regression scenario: a quiescent run archives exactly the rows `readLedgerEvidence` returns.

---

## LOW-3: Checkpoint ids are merged per field with `Math.max`, which can point past the newest existing snapshot after truncate + dedupe

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/runner/session-commit.ts#mergeCommittedCheckpoint:62-75`; `src/farmbench/runner/session-snapshot.ts:93-98` and `151-159`; `src/farmbench/persistence/run-store.ts#truncateRunAfterImpl:1077-1124`
- Why: `restoreSessionMutable` resets the checkpoint to the batch-start value, and a later re-commit can dedupe its snapshot into an older row (`writeSnapshotImpl:77-82`). The `Math.max` merge keeps the larger, stale `snapshotId`, so the checkpoint no longer identifies a real row boundary. A subsequent truncate deletes day-log/transcript rows above it while keeping the snapshot row they belong to.
- Exact fix: after a truncate, set `lastCommitted` to the actual maxima of the surviving rows (a fresh `checkpointRun`) rather than merging maxima across generations; or track a generation counter and discard older-generation ids.
- Positive regression scenario: rollback, re-commit an identical state (dedupe to an older snapshot), rollback again; the store stays consistent (no orphan day log / snapshot pair).
- Negative regression scenario: a normal commit still advances the checkpoint.

---

## LOW-4: The transcript slice committed with a phase lags one entry, so the last entry before a crash is lost

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/runner/session-commit.ts#commitSessionPhase:77-108` (slice at 93, length bump at 108)
- Why: the comment states that entries are appended after the tool call returns, so the slice ends at the previously committed length and the current call's entry "rides the following commit". A kill before that following commit drops the last transcript entry from durable evidence.
- Exact fix: commit the transcript tail after the tool result is appended (a small append `appendTranscriptEntries` call, already exposed for recovery paths), or include the pending entry in the phase commit.
- Positive regression scenario: after a kill following a tool call, the reopened store lists that call's transcript entry.
- Negative regression scenario: no transcript entry is listed twice.

---

## LOW-5: `inference_request` started rows are written but never reconciled on reopen

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/persistence/run-store.ts#beginInferenceRequest:627-639`, `#finishInferenceRequest:641-655`, `#listIncompleteInferenceRequests:723-746`; `src/farmbench/providers/session.ts:747`, `808`, `832`
- Why: the request table is the only provider-side journal, but no non-test caller outside `run-store.ts` consumes `listIncompleteInferenceRequests`; a crashed request stays `started` forever and no resume path marks it interrupted or retries it. (Also `recordProviderTurns` prunes in a second transaction, 691-721, unlike `recordProviderTurn`.)
- Exact fix: on run reopen, mark started requests `failed` with an `interrupted` reason (or surface them in the resume report), and move the batch prune into the insert transaction.
- Positive regression scenario: kill during a provider call, reopen; the request is reported interrupted exactly once and does not block the next attempt.
- Negative regression scenario: a completed request is never relabelled.
