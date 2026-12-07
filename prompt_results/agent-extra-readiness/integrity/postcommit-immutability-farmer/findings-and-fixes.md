# Findings and fixes

Ranked by severity. Evidence class `source-verified` unless noted. No runtime probe was authorized.

## F-06-1 (Medium) Rows migrated from schema v9 or earlier have no row digest and are accepted unverified

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#parseHashedRow` (233-248); `src/farmbench/persistence/migrations.ts` (195-204).
- Why: migration v10 adds `row_hash TEXT` with no backfill. `parseHashedRow` reads the stored digest and returns the decoded payload unchanged when it is `null` (`if (stored === null) return decoded`). Any ledger or event row written before v10, or re-inserted via `ON CONFLICT DO NOTHING` from a legacy state, therefore has no tamper evidence. The `state_hash` backfill exists for snapshots (`run-store.ts:982-994`) but there is no equivalent for ledger/events.
- Fix: add a v11 migration that recomputes `row_hash = sha256(canonical(payload_json))` for every ledger/event row, and make `parseHashedRow` fail closed (`ROW_HASH_MISSING`) once the backfill has run.
- Regression: positive — a legacy row with a tampered payload is rejected after backfill. Negative — an untouched legacy row still reads back identical.

## F-06-2 (Medium) In-place mutation of an already-committed posting is never re-checked

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` (150-201); `#writeSnapshotImpl` (72-73).
- Why: the append loop iterates `state.ledger.postings.slice(postingStart)` where `postingStart` is the persisted watermark. If engine code mutates `state.ledger.postings[i]` for `i < watermark` in place, the row is outside the slice, so the payload/hash comparison never runs. The snapshot is written with a hash recomputed from the already-mutated state (`72-73`), so the snapshot and its hash agree; only the normalized `ledger` row keeps the original payload. Nothing cross-checks the two on read.
- Fix: before writing the snapshot, verify every posting/event in the state against its stored row (or at least assert prefix stability), and add a read-time check that the snapshot's ledger/event arrays equal `readLedgerRows`/`readEventRows`.
- Regression: positive — after an in-place mutation of a committed posting, the commit throws or the read reports a mismatch. Negative — an append-only state still commits normally.

## F-06-3 (Low) Legacy snapshot rows with a NULL state hash skip hash verification

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (328-350).
- Why: verification only runs when `state_hash` is non-null; otherwise the function returns `stored ?? recomputed` after invariant checks. This is documented as a genuinely old store, and a backfill exists, but the read path will still accept an unhashed row if one survives.
- Fix: after the backfill migration, treat a NULL hash as `STATE_HASH_MISSING` instead of accepting it.

## F-06-4 (Low) Retained ledger/event rows make a divergent re-run fail hard instead of converging

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/persistence/run-store.ts#truncateRunAfterImpl` (1076-1124); `snapshot-storage.ts#persistLedgerAndEvents` (190-220).
- Why: rollback deliberately keeps ledger/events and resets the watermark to 0. The next commit rescans from 0 and, if the re-run produces a posting/event with the same id but different bytes (possible with counter-derived ids), throws `changed after commit`. That is correct immutability but a liveness hazard for the "re-run converges" claim in `lat.md/provenance-integrity.md#Snapshot integrity`.
- Fix: namespace posting/event ids by a run-attempt epoch so a post-rollback re-run cannot collide, or document and surface the conflict as a typed recoverable error.
- Regression: positive — a rollback followed by a divergent re-run converges without a raw throw. Negative — a genuine same-id byte change is still rejected.

## F-06-5 (Low) Snapshot read does not reconcile state rows against normalized ledger/event rows

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (328-350) vs `#readLedgerRows`/`#readEventRows` (266-284).
- Why: the snapshot hash proves the JSON is unchanged since it was written, and row hashes prove each normalized row is unchanged, but nothing proves the two representations describe the same postings. A divergence introduced before the snapshot hash was taken (F-06-2) is invisible.
- Fix: on verification or replay, compare the snapshot's posting/event ids and payloads with the normalized rows and report a typed mismatch.
