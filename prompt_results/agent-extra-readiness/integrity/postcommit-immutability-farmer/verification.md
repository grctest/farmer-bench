# Verification

## What was verified

- Appends are content-addressed and conflict-checked: `INSERT ... ON CONFLICT (run_id, posting_id) DO NOTHING`, then a comparison of `payload_json` and `row_hash` that throws on change (`src/farmbench/persistence/snapshot-storage.ts:164-201` for postings, `174-220` for events).
- No code path updates or deletes committed rows: a scoped search for `UPDATE ledger`, `UPDATE events`, `DELETE FROM ledger`, `DELETE FROM events` in `src/farmbench` returned no matches.
- Snapshot rows store a canonical hash and `parseSnapshotRow` recomputes and rejects a mismatch with `PersistedDataError('STATE_HASH_MISMATCH')` (`snapshot-storage.ts:328-350`), and the read path `readSnapshotImpl` calls it (`361-377`), so an integrity failure blocks the read.
- Per-row digest verification at read time (`parseHashedRow`, `233-248`; `readLedgerRow`/`readEventRows`, `266-284`; event archive reader `run-store.ts:880-889`).
- A phase commit is one transaction covering day log, snapshot (including ledger/event append and watermark), transcript and pruning (`run-store.ts#commitPhaseImpl`, `1192-1210`).
- Rollback retains ledger/events by design and resets the watermark (`run-store.ts#truncateRunAfterImpl`, `1076-1124`).

## What was not verified

- No dispatcher probe or 365-day run was executed; end-to-end behavior is `source-verified` only.
- The in-place mutation scenario (F-06-2) was not exercised at runtime; it is proven by reading the slicing logic.
- No legacy (pre-v10) database was opened.

## Queries used

- `grep row_hash src/farmbench/persistence`
- `grep 'UPDATE ledger|UPDATE events|DELETE FROM ledger|DELETE FROM events' src/farmbench` (include `*.ts`)
- `grep readLedgerRows|readEventRows|parseSnapshotRow|readWatermarks|writeWatermarks src/farmbench`
- `read src/farmbench/persistence/snapshot-storage.ts`
- `read src/farmbench/persistence/migrations.ts` (155-205)

## Evidence summary

| Claim | Class | Evidence |
|---|---|---|
| Committed rows cannot be rewritten through append path | source-verified | snapshot-storage.ts:190-220 |
| No in-place SQL update/delete of rows | source-verified | scoped grep: no matches |
| Tampered snapshot blocks the read | source-verified | snapshot-storage.ts:337-342, 361-377 |
| Legacy rows lack digests | source-verified | snapshot-storage.ts:238-239; migrations.ts:195-204 |
| Watermark slice skips committed rows | source-verified | snapshot-storage.ts:151-160, 184 |

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.
