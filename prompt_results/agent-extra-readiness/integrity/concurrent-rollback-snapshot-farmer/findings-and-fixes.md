# Findings and fixes - concurrent rollback snapshot

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

Summary: **1 High, 1 Medium, 1 Low**. Enhancement pass: unchanged (3 confirmed, 0 new).

---

## F15-1 - Rollback truncates the shared run store across contending sessions

- **Severity**: High (under the prompt's two-sessions-on-one-run scenario)
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable` (`:151-159`), `src/farmbench/persistence/run-store.ts#truncateRunAfterImpl` (`:1077-1104`)
- **Live-caller chain**: failed `invokeBatch` -> `restoreSessionMutable(session, snapshot)` -> `session.persistence.store.truncateRunAfter(session.persistence.runId, snapshot.checkpoint)` -> `DELETE FROM day_log/state_snapshot/transcript_entry WHERE run_id = ? AND id > ?` for the **whole run**.
- **Why**: the checkpoint is captured per session (`snapshotSessionMutable`, `:93-98`), but the delete predicate is per `runId`. When two provider sessions contend on one run (the prompt's setup), session A's snapshot watermark predates rows committed by session B. A's rollback deletes B's committed day logs, snapshots and transcript entries, and resets `run_meta.posting_watermark`/`event_watermark` to 0 (`:1102-1104`). B's durable side effects vanish even though B did not fail.
- **Reachability caveat**: in the shipped season orchestration each attempt has its own `runId`, so this is latent rather than observed in a standard season; it is exactly the contract the lens audits ("two contending provider sessions against one run").
- **Re-verified**: `src/farmbench/runner/session-snapshot.ts:93-98` (checkpoint from the per-session `lastCommitted`), `:151-159` (run-scoped truncate), `src/farmbench/persistence/run-store.ts:1042-1074` (`checkpointRunImpl` queries `MAX(id)` per table for the run), `:1077-1124` (deletes and watermark reset are all `WHERE run_id = ?`) (source-verified).
- **Exact fix**: scope the checkpoint and truncation to the session's own committed rows, e.g. record a per-session commit generation and delete only rows with `(run_id, session_id, id > checkpoint)`, or serialize phase commits per run with the semaphore so only one session can hold the write watermark at a time. Do not reset the posting/event watermarks to 0; restore them to the checkpoint values.
- **Improved fix**: `RunCheckpoint` carries only `dayLogId`/`snapshotId`/`transcriptId` (`run-store.ts:97-101`), so it cannot "restore them to the checkpoint values" as written - `checkpointRun` would have to capture `posting_watermark`/`event_watermark` too (or they must be re-derived from the retained ledger/events). The per-session generation also covers F15-3, so implement both with one shared store generation rather than two independent caches. Regression: B's commit after A's rollback sees generation bump and re-queries its checkpoint; A's truncate removes only rows tagged with A's session.
- **Regression scenario (positive)**: two sessions on one run; B commits a phase; A's batch fails and rolls back; assert B's day logs/snapshots/transcript rows still exist and B's watermarks are intact.
- **Regression scenario (negative)**: single session; a failed batch still removes exactly its own post-checkpoint rows (the existing `invoke-batch-rollback` expectations hold).

---

## F15-2 - Transcript restore is length-only, so a trimmed batch loses head entries and keeps tail entries

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable` (`:136-140`); trimming writers `src/farmbench/runner/dispatcher-transcript.ts:105-114` and `src/farmbench/runner/session-commit.ts:108-116`
- **Live-caller chain**: `recordTranscriptEntry` (no persistence) or `commitSessionPhase` (persistence) trims with `transcript.splice(0, drop)` when length exceeds `MAX_TRANSCRIPT_ENTRIES` (5000, `src/farmbench/runner/limits.ts:19`) -> a later failed batch calls `restoreSessionMutable` -> `session.transcript.length = snapshot.transcriptLength` only sets the length.
- **Why**: `splice(0, drop)` removes the oldest entries, keeping the length at 5000. If the snapshot length was also 5000, the length assignment is a no-op while the content shifted: the pre-batch head is gone and the post-snapshot entries remain. If the snapshot length was smaller, the assignment drops the tail but still cannot restore the head. Either way the transcript after rollback is neither the pre-batch transcript nor a clean truncation - lines are lost and others duplicated relative to the snapshot.
- **Re-verified**: `src/farmbench/runner/session-snapshot.ts:88-89` (lengths only), `:136-140` (length assignment); trimming at `src/farmbench/runner/dispatcher-transcript.ts:105-114` and `src/farmbench/runner/session-commit.ts:109-116`; `MAX_TRANSCRIPT_ENTRIES = 5_000` at `src/farmbench/runner/limits.ts:19` (source-verified; the commit trim starts at line 109, not 108).
- **Exact fix**: snapshot the transcript entries themselves (or a structural copy of the trimmed slice plus the trim offset), and on restore splice back the removed head and truncate the tail. Cheapest correct option: store `transcript: [...session.transcript]` in the snapshot (entries are immutable records) and restore with `session.transcript.splice(0, session.transcript.length, ...snapshot.transcript)`; recompute `persistedTranscriptLength` from the restored content.
- **Regression scenario (positive)**: fill the transcript to `MAX_TRANSCRIPT_ENTRIES`, snapshot, push enough entries to force a trim, then restore; assert the transcript deep-equals the snapshot and `persistedTranscriptLength` is consistent.
- **Regression scenario (negative)**: a batch that never trims still restores to the exact pre-batch transcript (length and content), preserving the current `invoke-batch-rollback` expectations.

---

## F15-3 - Contending session's `lastCommitted` watermark is left pointing at deleted rows

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable` (`:151-159`), `src/farmbench/runner/session-commit.ts#mergeCommittedCheckpoint` (`:62-75`)
- **Live-caller chain**: A's rollback truncates the store -> B's `session.lastCommitted` still holds the pre-truncation ids -> B's next `commitSessionPhase` merges with `Math.max` against those stale ids and can write a checkpoint that no longer corresponds to rows.
- **Why**: only the failing session assigns `lastCommitted = snapshot.checkpoint`; the contending session is not notified. With stale high-water marks, later reads/truncations can skip or delete the wrong range.
- **Re-verified**: `src/farmbench/runner/session-snapshot.ts:151-159` (only the failing session is updated), `src/farmbench/runner/session-commit.ts:62-75` (`mergeCommittedCheckpoint` takes `Math.max` against the cached watermark) (source-verified).
- **Exact fix**: after a truncation, invalidate `lastCommitted` on every session sharing the run (e.g. bump a shared store generation that each session checks before merging), or recompute the checkpoint from the store instead of trusting the cached watermark.
- **Regression scenario (positive)**: two sessions; A rolls back; assert B's next commit uses a freshly queried checkpoint, not the stale ids.
- **Regression scenario (negative)**: single session keeps reusing its checkpoint (no extra query) as today.

## Enhancement pass summary

| Finding | Original | Disposition |
| --- | --- | --- |
| F15-1 | High (two-session contract) | Confirmed; fix improved (checkpoint lacks watermarks; share one generation with F15-3) |
| F15-2 | Medium | Confirmed (cited line ranges re-pinned) |
| F15-3 | Low | Confirmed |

Counts: 3 confirmed / 0 corrected / 0 invalidated / 0 new. No new defect was found: the remaining seams (`lastNightClosed` aliasing, retained ledger/event rows, `LAST_PROJECTED_OBSERVATION`) were checked and are either immutable-by-convention or consistent with the delta contract, so they are not raised. Runtime not re-probed.
