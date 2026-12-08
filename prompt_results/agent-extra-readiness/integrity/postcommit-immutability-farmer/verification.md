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

## Enhancement pass

Re-verified against current source on 2026-12-07:

- `parseHashedRow` still returns a decoded row when `row_hash` is null
  (`snapshot-storage.ts:233-248`); v10 still adds the columns without a backfill
  (`migrations.ts:192-204`); `backfillNormalizedRecords` runs at the v3 step
  before the column exists (`run-store.ts:830-836`); only snapshot hashes are
  backfilled (`run-store.ts:971-995`).
- The append loop still slices from the persisted watermark
  (`snapshot-storage.ts:184,203`) and the snapshot hash is computed from the
  current state (`72-73`).
- `parseSnapshotRow` still accepts a null state hash (`336-342`).
- Rollback still retains ledger/events and resets both watermarks
  (`run-store.ts:1076-1124`).
- No `UPDATE ledger`/`UPDATE events`/`DELETE FROM ledger|events` statement exists
  in `src/farmbench` (grep, no matches).
- `readLedgerRows`/`readEventRows` verify per-row digests
  (`snapshot-storage.ts:266-284`) but nothing cross-checks them against the
  snapshot.

Could not re-verify: runtime behaviour of a real rollback/re-run, an actual
pre-v10 store, and the 365-day season - all remain not re-probed.

Queries used: `parseHashedRow|parseSnapshotRow|persistLedgerAndEvents`,
`row_hash|MIGRATIONS|backfill`, `truncateRunAfterImpl|writeSnapshotImpl`,
`DELETE FROM (ledger|events)|UPDATE (ledger|events) SET`.

Evidence-class summary: all enhancement claims are source-verified; no
runtime-probed or committed-artifact claims changed.
