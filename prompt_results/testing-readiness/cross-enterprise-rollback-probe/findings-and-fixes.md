# Findings and fixes

Ranked by severity. Evidence class for every finding: **source-verified** (direct file reads). Runtime not re-probed; no failure was injected at runtime. No finding changes NAV or the score formula by itself.

Summary: Critical 0 / High 0 / Medium 1 / Low 3.

## F-54-1 - Medium - `harnessErrors` survives batch rollback and enters scored attempt evidence

- Files/symbols: `src/farmbench/runner/dispatcher.ts` `ToolSession.harnessErrors` (299), `pushHarnessError` (999-1005), call sites (1475-1493, 1495-1505), `invokeBatch` restore (1718, 1748); `src/farmbench/runner/session-snapshot.ts` `SessionMutableSnapshot` (11-35), `snapshotSessionMutable` (67-99), `restoreSessionMutable` (101-160); `src/farmbench/season/manifests.ts` `SCORED_ATTEMPT_FIELDS` (30-69); `src/farmbench/runner/failure-classification.ts:38-50`; `src/farmbench/season/attempt.ts:611-613`.
- Why: a handler that throws a harness-class fault appends to `session.harnessErrors`, which is neither captured nor restored by the batch snapshot. The batch's farm state and store rows are undone, but the fault remains, is copied into the attempt manifest, participates in `attemptContentHash`/`archiveSeal`, and can force `failureClass: 'harness_error'` - so a fully rolled-back batch still changes the attempt's evidence and classification. This directly contradicts "atomic undo ... all roll back together".
- Exact fix: add `harnessErrorsLength` (or a slice copy) to `SessionMutableSnapshot`, capture it in `snapshotSessionMutable`, and truncate in `restoreSessionMutable` exactly like the transcript; alternatively record the fault only after the batch outcome is known to be final. Add a regression test that injects a throwing handler in a two-call batch and asserts `session.harnessErrors` is empty after rollback.
- Positive scenario: a rolled-back batch leaves no harness fault in the attempt manifest.
- Negative scenario: a harness fault outside a batch (single failing call) is still recorded.

## F-54-2 - Low - Normalized ledger/event rows from a failed batch are retained

- Files/symbols: `src/farmbench/persistence/run-store.ts#truncateRunAfter` (1085-1123), `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` (142-230), `#readLedgerRows` (267-274).
- Why: rollback deletes snapshot/day-log/transcript rows after the checkpoint and resets watermarks, but ledger and event rows are content-addressed and deliberately kept (`lat.md/persistence.md:17`). If the retry takes a different path and never recreates a posting id from the failed attempt, `readLedgerEvidence` returns a row that is not in the restored state - an evidence/state divergence, though not a stranded asset.
- Exact fix: tag normalized rows with the snapshot/commit generation and filter evidence reads by the live generation, or delete rows above the checkpoint on rollback while keeping `ON CONFLICT` convergence for the retry. Document the chosen semantics in `lat.md/persistence.md`.
- Positive scenario: ledger evidence after a retry matches the retried state.
- Negative scenario: a same-path retry still converges without duplicate rows.

## F-54-3 - Low - `gridWorld.lastStats` is not restored

- Files/symbols: `src/farmbench/engine/spatial/grid-tick.ts#GridWorld` (301-318), stats assignment (1358-1359); `src/farmbench/runner/session-snapshot.ts:141-147` restores only `store` and clears the rollup cache.
- Why: a failed batch that advanced a grid tick leaves the failed run's per-field stats in the world; they are diagnostics only, but they are read by telemetry after a rollback.
- Exact fix: capture `lastStats` in the session snapshot and restore it alongside the store, or document that telemetry is best-effort.
- Positive scenario: telemetry after rollback matches the restored grid.
- Negative scenario: no gameplay value changes.

## F-54-4 - Low - Rollback restores state by reference and cannot detect an in-place mutation

- Files/symbols: `src/farmbench/runner/session-snapshot.ts:71, 106` (run captured and restored by reference); `src/farmbench/engine/facade.ts#stateHash` (447-449); `src/farmbench/core/canonical.ts:120-131` (opt-in cache verification only).
- Why: the engine contract is immutable updates, so sharing is safe by design. But a single handler that mutates a nested object in place would poison both the snapshot and the restored state, and `invokeBatch` never compares a pre/post canonical hash. Under `FARMBENCH_VERIFY_CACHE=1` the next NAV/canonical cache hit can throw, but the batch itself reports success/rollback without noticing.
- Exact fix: under the verify flag (or always, cheaply at batch boundaries), compute `canonicalHash(session.run.state)` before the batch and after restore, and reject/record a `CANONICAL_CACHE_MUTATION`-style harness fault when they differ; keep the snapshot's run reference but assert hash equality.
- Positive scenario: an in-place mutation is caught at the batch boundary.
- Negative scenario: no hash change for immutable updates.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 3 |

Fix collisions: F-54-1 and F-54-4 both extend `SessionMutableSnapshot`/`restoreSessionMutable` and should land together; F-54-2 is a persistence-semantics change; F-54-3 is a one-line capture/restore.
