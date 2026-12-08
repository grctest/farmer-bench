# Findings and fixes - batch-rollback farmer

Ranked by severity. Evidence classes: source-verified, committed-artifact, runtime-probed, historical. No runtime probe was run in this audit.

## F09-1 - `harnessErrors` is not restored by batch rollback (Medium)

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/runner/session-snapshot.ts#SessionMutableSnapshot` (10-35), `#snapshotSessionMutable` (67-99), `#restoreSessionMutable` (102-160); `src/farmbench/runner/dispatcher.ts#ToolSession.harnessErrors` (297), `#pushHarnessError` (988-994).
- **Live-caller chain:** `invokeBatch` (`dispatcher.ts`, 1698/1728) -> `snapshotSessionMutable`/`restoreSessionMutable`; `invokeToolCore` -> `pushHarnessError` -> `appendHarnessFault(session.harnessErrors, ...)` (993); consumed by `src/farmbench/providers/session.ts` (1120) and `src/farmbench/season/attempt.ts` (611).
- **Why:** The snapshot claims "every mutable seam" but omits `harnessErrors`. A failed batch whose step throws a harness-classified fault leaves that fault in the session after state is rolled back, contaminating attempt-level failure classification with evidence from calls that were undone.
- **Exact fix:** Add `readonly harnessErrors: readonly HarnessFault[]` to `SessionMutableSnapshot`; in `snapshotSessionMutable` set `harnessErrors: [...session.harnessErrors]`; in `restoreSessionMutable` set `session.harnessErrors.length = snapshot.harnessErrors.length` (or restore a fresh copy). Keep any fault recorded *outside* the batch.
- **Positive regression scenario:** a `--seed 1` session where batch step 2 triggers a `HarnessError`; after `invokeBatch` returns, `session.harnessErrors` is empty and the attempt is not marked harness-failed.
- **Negative regression scenario:** a harness fault raised by a single non-batch call (or after the batch) is still retained and still fails the attempt.
- **Re-verified**: `dispatcher.ts:297,988-994` (field + append), `session-snapshot.ts:11-35,67-99,102-160` (no `harnessErrors`), consumers `providers/session.ts:1120` and `season/attempt.ts:611` (source-verified). The fix is valid as written: `harnessErrors` is append-only and never trimmed (`grep harnessErrors`: init `:461`, append `:993`, reads only), so truncating to the snapshot length is safe. The transcript is the counter-example (NEW-01).

## F09-2 - `run` is captured by reference; in-place state mutation would survive rollback (Low)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable` (line 71), `#restoreSessionMutable` (line 106).
- **Live-caller chain:** `invokeBatch` (1698, 1728).
- **Why:** The snapshot stores `run: session.run` and restore reassigns the same reference. This is correct because every tool handler returns a new state object (`dispatcher.ts`, 1536 `let nextRun = { ...session.run, state: nextState }`), but it is an implicit contract: one handler that mutates nested arrays/objects in place would leave residue. No live in-place mutator was found.
- **Exact fix:** Either document the immutable-state requirement at the snapshot seam, or (defensive) store `run: { ...session.run, state: structuredClone(session.run.state) }`. The clone is costly per batch, so documentation plus an invariant assertion is preferable.
- **Positive regression scenario:** a synthetic handler that mutates `state.workOrders[0].status` in place; after a failed batch the order status is the pre-batch value.
- **Negative regression scenario:** a normal handler returning a new state still rolls back to the pre-batch state and no deep clone is paid on every successful batch.
- **Re-verified**: `session-snapshot.ts:12,71,106`; every dispatch path builds a new run object (`dispatcher.ts:1536,1588`), and the only in-place session writes are to explicitly snapshotted collections (source-verified). The fix is valid as written; documentation plus a dev-mode frozen-state assertion is the cheaper option.

## F09-3 - No seam-level rollback evidence in the agent response (Low)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeBatch` (1756-1796).
- **Live-caller chain:** provider/play/human-baseline batch loops.
- **Why:** The response carries restored `stateHash`/`navCents` and a `ROLLED_BACK` marker for earlier calls, but no per-seam diff (grid checksum, restored work-order ids, harness faults). The prompt explicitly asks for an observability finding when surviving seams are not surfaced. `get_grid_status` and `get_observation` can be queried separately, so this is inconvenient rather than blocking.
- **Exact fix:** In the rollback branch, add a bounded `rollback` object to the failing envelope: `{ restoredStateHash, restoredNavCents, gridChecksum: sessionSpatialTelemetry(session).checksum, transcriptLength, harnessErrors: session.harnessErrors.length }`.
- **Positive regression scenario:** after a failed batch the envelope reports the grid checksum equal to the pre-batch `get_grid_status` checksum.
- **Negative regression scenario:** a successful batch emits no `rollback` object and its payload is unchanged.
- **Re-verified**: `dispatcher.ts:1756-1796` (restored hash/NAV and `ROLLED_BACK` data); `sessionSpatialTelemetry` exists at `session-commit.ts:49-59` and is already imported by the dispatcher (`:100`), so the proposed field is buildable (source-verified). The fix is valid as written; report `harnessErrors.length` only after F09-1 is fixed, or it will show surviving faults as if they were restored.

## New findings (enhancement pass)

### NEW-01 - Transcript restore is length-only, so a trimmed transcript is not rolled back

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable` (`:136-140`), `#snapshotSessionMutable` (`:88-89`); trimming writers `src/farmbench/runner/dispatcher-transcript.ts#recordTranscriptEntry` (`:105-114`) and `src/farmbench/runner/session-commit.ts#commitSessionPhase` (`:109-116`); `MAX_TRANSCRIPT_ENTRIES` (`src/farmbench/runner/limits.ts:19`).
- **Live-caller chain:** `invokeBatch` (`dispatcher.ts:1698,1728`) -> snapshot/restore; the transcript is trimmed with `splice(0, drop)` when it exceeds 5,000 entries (no-persistence path in `recordTranscriptEntry`, persisted path in `commitSessionPhase`).
- **Why:** The snapshot stores only `transcriptLength`; restore assigns `session.transcript.length`. Once trimming has removed head entries, a length assignment cannot put them back: if the snapshot length equals the trimmed length it is a no-op that leaves post-snapshot entries in place; if it is smaller it drops the tail but still cannot restore the head. A failed batch after a trim therefore returns a transcript that is neither the pre-batch transcript nor a clean truncation. Same root cause as `concurrent-rollback-snapshot-farmer#F15-2` (Medium), which owns the canonical fix.
- **Exact fix:** Store the transcript entries themselves (they are immutable records) in `SessionMutableSnapshot` and restore with `session.transcript.splice(0, session.transcript.length, ...snapshot.transcript)`; recompute `persistedTranscriptLength` from the restored content. Follow `concurrent-rollback-snapshot-farmer#F15-2` rather than fixing it twice.
- **Positive regression scenario:** fill to `MAX_TRANSCRIPT_ENTRIES`, snapshot, push enough entries to force a trim, then roll back; the transcript deep-equals the snapshot and `persistedTranscriptLength` is consistent.
- **Negative regression scenario:** a batch that never trims still restores the exact pre-batch transcript (length and content).

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 (includes NEW-01 from the enhancement pass) |
| Low | 2 |

## Enhancement pass summary

| Finding | Original | Disposition |
| --- | --- | --- |
| F09-1 | Medium | Confirmed; fix valid (`harnessErrors` is append-only) |
| F09-2 | Low | Confirmed; fix valid |
| F09-3 | Low | Confirmed; fix valid (`sessionSpatialTelemetry` exists) |
| NEW-01 | - | New, Medium (canonical duplicate of concurrent-rollback-snapshot-farmer#F15-2) |

Counts: 3 confirmed / 0 corrected / 0 invalidated / 1 new. Runtime not re-probed (source audit only; no dispatcher probe authorized).
