# Findings and fixes

Severity-ranked, all source-verified (no runtime probe; the Bun runtime is not installed here).

## F1 — LOW: `writeWatermarks` is an exported cursor mutator without a transaction contract

- Where: `src/farmbench/persistence/snapshot-storage.ts#writeWatermarks` (lines 128–140) executes `UPDATE run_meta ...`; its only caller is `persistLedgerAndEvents` inside `commitPhaseImpl`'s `db.transaction` (`run-store.ts` lines 1288–1306).
- Why it matters: a future caller outside a transaction could advance the cursor without appending its rows (a gap), or append without the cursor (a harmless rescan).
- Fix: make it module-private (export only for tests) or require a transaction handle, and document "must run in the same transaction as the appends".

## F2 — LOW: rollback resets watermarks to zero, forcing a full rescan

- Where: `src/farmbench/persistence/run-store.ts#truncateRunAfterImpl` runs `UPDATE run_meta SET posting_watermark = 0, event_watermark = 0` (lines 1198–1210).
- Why it matters: correct but O(n) per rollback; long seasons rescan thousands of rows.
- Fix: store the checkpoint's posting/event counts and restore those instead of 0; the content-addressed inserts still make it idempotent.

## F3 — LOW: a watermark is a count, not an identity set

- Where: `persistLedgerAndEvents` slices by `watermarks.postingCount` (lines 160–170).
- Why it matters: it is only valid while the arrays are append-only and rollback resets the cursor. Any future in-place reorder of the arrays would skip rows.
- Fix: assert the prefix identity (e.g., store the last persisted posting id) or document the append-only precondition on `FarmState.ledger`.

## F4 — LOW: no committed rollback/replay probe
- Where: unit suites cover the store, but no artifact records a forced rollback followed by a replay.
- Fix: add a probe that commits N phases, truncates to a checkpoint, re-commits, and asserts the ledger/event row sets are identical and each row appears once.

## Verdict

The exactly-once cursor contract holds: the cursor advances inside the same transaction as the rows, rollback resets it, and the rescan is idempotent.
