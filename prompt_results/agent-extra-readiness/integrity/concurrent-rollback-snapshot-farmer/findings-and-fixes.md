# Findings and fixes - concurrent-rollback snapshot farmer (re-run)

Fresh audit of current source. Ranked Critical/High/Medium/Low. Evidence class: source-verified
(file:line) unless noted. No runtime probe was authorized by the re-run rules.

Summary: Critical 0, High 0, Medium 0, Low 5.

Core result first: **the rollback is complete for the documented seams and honest about the
counters.** The findings are contract and edge-case gaps, not a leaking rollback.

---

## CR-01 - `run` is snapshotted by reference, so rollback is exact only while FarmState is immutable

- **Severity:** Low
- **File/symbol:** `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable`,
  `#restoreSessionMutable`
- **Why:** `run: session.run` (`session-snapshot.ts:71`) and `session.run = snapshot.run`
  (`:106`). The grid store is deep-cloned, the farm state is not. A handler that mutated a
  nested state object in place would already be in the snapshot, so restore would be a no-op
  for that mutation. The dispatcher and handlers traced return new objects
  (`{ ...state, ... }`), so this is a latent precondition, not a live bug.
- **Exact fix:** state the immutability precondition in the `SessionMutableSnapshot` doc
  comment and optionally deep-freeze state in development builds so in-place mutation throws
  at the mutation site.
- **Positive regression scenario:** a handler that pushes into `state.notices` in place is
  caught (freeze throws) or rolled back (deep copy).
- **Negative regression scenario:** normal batches keep object identity on restore, so
  `nextState !== session.run.state` comparisons and hashes are unchanged.

---

## CR-02 - Length-based transcript restore can create empty slots after a mid-batch trim

- **Severity:** Low
- **File/symbol:** `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable`;
  `src/farmbench/runner/session-commit.ts#commitSessionPhase`
- **Why:** restore assigns `session.transcript.length = snapshot.transcriptLength`
  (`session-snapshot.ts:136`), but a commit inside the batch may have trimmed entries
  (`session-commit.ts:109-116`, `MAX_TRANSCRIPT_ENTRIES = 5000`, `limits.ts:19`). If the live
  length is below the snapshot length, assigning a larger length pads with empty slots. The
  snapshot records only the length, not the entries, so an in-place mutation of an existing
  entry is also not undone.
- **Exact fix:** clamp to the current length
  (`Math.min(snapshot.transcriptLength, session.transcript.length)`) or snapshot the entries
  themselves (`session.transcript.slice()`).
- **Positive regression scenario:** a rollback after a trimming commit leaves no holes and
  `persistedTranscriptLength` stays consistent.
- **Negative regression scenario:** a normal rollback still truncates exactly to the snapshot length.

---

## CR-03 - `harnessErrors` is intentionally not rolled back but not documented as such

- **Severity:** Low
- **File/symbol:** `src/farmbench/runner/dispatcher.ts` (`appendHarnessFault`);
  `src/farmbench/runner/session-snapshot.ts#SessionMutableSnapshot`
- **Why:** harness faults are evidence for attempt classification and must survive a rollback,
  but the snapshot contract (`session-snapshot.ts:11-35`) does not say which seams are
  deliberately retained. A reader cannot tell intent from omission.
- **Exact fix:** add one sentence to the snapshot doc comment: "harnessErrors is retained on
  purpose; it is evidence, not session state."
- **Positive regression scenario:** a handler fault in a failed batch is still in the attempt manifest.
- **Negative regression scenario:** a successful batch keeps no fault entries.

---

## CR-04 - Contending-session ordering is enforced by the run lock and max-merged watermarks, not the semaphore

- **Severity:** Low
- **File/symbol:** `src/farmbench/runner/semaphore.ts#ProviderSemaphore`;
  `src/farmbench/persistence/run-directory.ts#acquireRunLock`;
  `src/farmbench/runner/session-commit.ts#mergeCommittedCheckpoint`
- **Why:** the prompt names `ProviderSemaphore` and `commitSessionPhase` as the ordering
  authority. The semaphore only caps concurrent provider calls (FIFO wake, idempotent release,
  `semaphore.ts:19-111`); it plays no part in commit ordering. Cross-session exclusion is the
  exclusive lock file (`run-directory.ts:237-292`) and watermark monotonicity is the
  `Math.max` merge (`session-commit.ts:62-75`). The contract holds, but the named mechanism is
  not the one enforcing it.
- **Exact fix:** document in `lat.md/runner-internals.md#Concurrency and commit helpers` that the
  run-directory lock serializes writers and `mergeCommittedCheckpoint` keeps ids monotonic;
  describe the semaphore as a provider cap only.
- **Positive regression scenario:** two sessions racing on one run directory make the second
  writer fail with `already locked`, and no watermark regresses.
- **Negative regression scenario:** a single session's commit path is unchanged.

---

## CR-05 - Grid roll-up cache entries are cleared but cache telemetry is not restored

- **Severity:** Low
- **File/symbol:** `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable`;
  `src/farmbench/engine/spatial/parallel/rollup-cache.ts#RollupCache`
- **Why:** restore clears `entries` (`session-snapshot.ts:147`) but leaves `hits`, `misses`,
  `bumps`, `lastBumpReason` and the per-scope stats at their post-batch values; `GridWorld.lastStats`
  is also not restored. `sessionOperatorTelemetry` reports these as evidence, so after a rollback
  the agent can see cache statistics computed against discarded rasters.
- **Exact fix:** capture the counters (or a full cache clone) in `SessionMutableSnapshot` and
  restore them with the entries, or label the telemetry as "since session start, including
  rolled-back work".
- **Positive regression scenario:** after a failed batch the reported roll-up stats equal the pre-batch snapshot.
- **Negative regression scenario:** a successful batch still accumulates stats normally.

---

## Confirmed good (not re-reported)

- Snapshot/restore covers the documented mutable seams (`session-snapshot.ts:11-35`,
  `67-160`).
- Guard counters stay monotonic (`:124-135`).
- Grid field data is deep-cloned with typed arrays and `DirtyChunks` state preserved
  (`:45-64`), and roll-up entries are cleared on restore (`:147`).
- Durable rows are truncated to the checkpoint and `lastCommitted` is restored (`:151-159`).
- `invokeBatch` rolls back on the first failed call and rewrites prior envelopes as
  `ROLLED_BACK` (`dispatcher.ts:1748-1812`).
- The run-directory lock prevents two writers (`run-directory.ts:237-292`).
