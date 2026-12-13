# Stage 4 - Event commit

Confirm events, not just ledger postings, are written through the same immutable append path.

## What works

- `persistLedgerAndEvents` writes events with the same `ON CONFLICT (run_id, event_id) DO NOTHING` insert and the same payload/hash mismatch check as ledger postings (`snapshot-storage.ts:174-183,203-220`).
- `readEventRows` verifies each event row's digest on read (`snapshot-storage.ts:277-284`), and `readEventEvidenceWithSeqImpl` does the same while preserving the row sequence (`run-store.ts:874-900`).
- Events are also embedded in `state_json`, so the snapshot-level hash covers them as well (`parseSnapshotRow`, `:335`).
- The hub validates event ids for uniqueness (`invariants.ts:1290-1293`).

## What is missing

- Same as stage 3: legacy rows with a null `row_hash` are returned unverified (`run-store.ts:889-900`), and a detected mismatch throws a typed `PersistedDataError` only on the read path, while the write path throws the untyped `Error` (`P-01`).

## Verdict

Functional: events share the immutable append path with ledger postings.
