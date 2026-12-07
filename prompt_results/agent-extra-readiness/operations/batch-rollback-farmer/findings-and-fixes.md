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

## F09-2 - `run` is captured by reference; in-place state mutation would survive rollback (Low)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable` (line 71), `#restoreSessionMutable` (line 106).
- **Live-caller chain:** `invokeBatch` (1698, 1728).
- **Why:** The snapshot stores `run: session.run` and restore reassigns the same reference. This is correct because every tool handler returns a new state object (`dispatcher.ts`, 1536 `let nextRun = { ...session.run, state: nextState }`), but it is an implicit contract: one handler that mutates nested arrays/objects in place would leave residue. No live in-place mutator was found.
- **Exact fix:** Either document the immutable-state requirement at the snapshot seam, or (defensive) store `run: { ...session.run, state: structuredClone(session.run.state) }`. The clone is costly per batch, so documentation plus an invariant assertion is preferable.
- **Positive regression scenario:** a synthetic handler that mutates `state.workOrders[0].status` in place; after a failed batch the order status is the pre-batch value.
- **Negative regression scenario:** a normal handler returning a new state still rolls back to the pre-batch state and no deep clone is paid on every successful batch.

## F09-3 - No seam-level rollback evidence in the agent response (Low)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeBatch` (1756-1796).
- **Live-caller chain:** provider/play/human-baseline batch loops.
- **Why:** The response carries restored `stateHash`/`navCents` and a `ROLLED_BACK` marker for earlier calls, but no per-seam diff (grid checksum, restored work-order ids, harness faults). The prompt explicitly asks for an observability finding when surviving seams are not surfaced. `get_grid_status` and `get_observation` can be queried separately, so this is inconvenient rather than blocking.
- **Exact fix:** In the rollback branch, add a bounded `rollback` object to the failing envelope: `{ restoredStateHash, restoredNavCents, gridChecksum: sessionSpatialTelemetry(session).checksum, transcriptLength, harnessErrors: session.harnessErrors.length }`.
- **Positive regression scenario:** after a failed batch the envelope reports the grid checksum equal to the pre-batch `get_grid_status` checksum.
- **Negative regression scenario:** a successful batch emits no `rollback` object and its payload is unchanged.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 2 |
