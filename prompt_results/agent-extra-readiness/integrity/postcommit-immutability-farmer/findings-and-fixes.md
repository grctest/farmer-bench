# Findings and fixes

Ranked by severity. Evidence class `source-verified` unless noted. No runtime probe was authorized.

## F-06-1 (Medium) Rows migrated from schema v9 or earlier have no row digest and are accepted unverified

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#parseHashedRow` (233-248); `src/farmbench/persistence/migrations.ts` (195-204).
- Why: migration v10 adds `row_hash TEXT` with no backfill. `parseHashedRow` reads the stored digest and returns the decoded payload unchanged when it is `null` (`if (stored === null) return decoded`). Any ledger or event row written before v10, or re-inserted via `ON CONFLICT DO NOTHING` from a legacy state, therefore has no tamper evidence. The `state_hash` backfill exists for snapshots (`run-store.ts:982-994`) but there is no equivalent for ledger/events.
- Fix: add a v11 migration that recomputes `row_hash = sha256(canonical(payload_json))` for every ledger/event row, and make `parseHashedRow` fail closed (`ROW_HASH_MISSING`) once the backfill has run.
- Regression: positive — a legacy row with a tampered payload is rejected after backfill. Negative — an untouched legacy row still reads back identical.
- Re-verified: `parseHashedRow` still returns on a null digest (`snapshot-storage.ts:239`, source-verified); v10 still only adds the columns (`migrations.ts:192-204`); `backfillNormalizedRecords` runs at the v3 migration step before the column exists (`run-store.ts:830-836`), and the only hash backfill is for `state_snapshot` (`run-store.ts:971-995`).
- Cross-report note: the schema-version-migration-gate report's FB11-M1 also touches the null-hash path. Land the v11 backfill first, then make `parseHashedRow` fail closed, and coordinate both fixes with that report so a read-only open of a v10 store does not start failing before the backfill exists.

## F-06-2 (Medium) In-place mutation of an already-committed posting is never re-checked

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` (150-201); `#writeSnapshotImpl` (72-73).
- Why: the append loop iterates `state.ledger.postings.slice(postingStart)` where `postingStart` is the persisted watermark. If engine code mutates `state.ledger.postings[i]` for `i < watermark` in place, the row is outside the slice, so the payload/hash comparison never runs. The snapshot is written with a hash recomputed from the already-mutated state (`72-73`), so the snapshot and its hash agree; only the normalized `ledger` row keeps the original payload. Nothing cross-checks the two on read.
- Fix: before writing the snapshot, verify every posting/event in the state against its stored row (or at least assert prefix stability), and add a read-time check that the snapshot's ledger/event arrays equal `readLedgerRows`/`readEventRows`.
- Regression: positive — after an in-place mutation of a committed posting, the commit throws or the read reports a mismatch. Negative — an append-only state still commits normally.
- Re-verified: the append loop still starts at the persisted watermark (`snapshot-storage.ts:184,203`, source-verified) and the snapshot hash is still computed from the current state (`snapshot-storage.ts:72-73`).

## F-06-3 (Low) Legacy snapshot rows with a NULL state hash skip hash verification

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (328-350).
- Why: verification only runs when `state_hash` is non-null; otherwise the function returns `stored ?? recomputed` after invariant checks. This is documented as a genuinely old store, and a backfill exists, but the read path will still accept an unhashed row if one survives.
- Fix: after the backfill migration, treat a NULL hash as `STATE_HASH_MISSING` instead of accepting it.
- Re-verified: `parseSnapshotRow` still accepts a null hash (`snapshot-storage.ts:336-342`, source-verified); the snapshot hash backfill exists (`run-store.ts:971-995`). Same ordering constraint as F-06-1: backfill before failing closed.

## F-06-4 (Low) Retained ledger/event rows make a divergent re-run fail hard instead of converging

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/persistence/run-store.ts#truncateRunAfterImpl` (1076-1124); `snapshot-storage.ts#persistLedgerAndEvents` (190-220).
- Why: rollback deliberately keeps ledger/events and resets the watermark to 0. The next commit rescans from 0 and, if the re-run produces a posting/event with the same id but different bytes (possible with counter-derived ids), throws `changed after commit`. That is correct immutability but a liveness hazard for the "re-run converges" claim in `lat.md/provenance-integrity.md#Snapshot integrity`.
- Fix: namespace posting/event ids by a run-attempt epoch so a post-rollback re-run cannot collide, or document and surface the conflict as a typed recoverable error.
- Regression: positive — a rollback followed by a divergent re-run converges without a raw throw. Negative — a genuine same-id byte change is still rejected.
- Re-verified: `truncateRunAfterImpl` still deletes snapshots/tasks/memory/grid/transcript and resets both watermarks to zero while leaving ledger/events (`run-store.ts:1076-1124`, source-verified).

## F-06-5 (Low) Snapshot read does not reconcile state rows against normalized ledger/event rows

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (328-350) vs `#readLedgerRows`/`#readEventRows` (266-284).
- Why: the snapshot hash proves the JSON is unchanged since it was written, and row hashes prove each normalized row is unchanged, but nothing proves the two representations describe the same postings. A divergence introduced before the snapshot hash was taken (F-06-2) is invisible.
- Fix: on verification or replay, compare the snapshot's posting/event ids and payloads with the normalized rows and report a typed mismatch.
- Re-verified: `readLedgerRows`/`readEventRows` verify per-row digests (`snapshot-storage.ts:266-284`, source-verified), while `parseSnapshotRow` never reads those rows (`328-350`).

---

## New findings (enhancement pass)

## NEW-01 (Low) - Row digests authenticate `payload_json` only; normalized `tick`/`start_tick` columns are unverified

- Severity: Low
- Evidence class: `source-verified`
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` (164-220), `#parseHashedRow` (233-248), `#readLedgerRows` (266-274), `#readEventRows` (276-284).
- Why: the stored `row_hash` is `sha256(canonicalStringify(payload))` (186, 205), while the normalized `tick`/`start_tick` column is written separately from the payload (`posting.tick`, `event.startTick`, 188/207). `parseHashedRow` re-hashes only the decoded payload (240), so an out-of-band edit of the `tick` column is not detected even though readers order and window by that column (`readLedgerRows` orders by `tick`, 270). The payload still carries its own `tick`, so the two can silently disagree.
- Fix: include the normalized column in the digest (hash `tick + '\0' + payload`) or, on read, assert `row.tick === decoded.tick` / `row.start_tick === decoded.startTick` and report a typed mismatch.
- Regression: positive - change only the `tick` column of a committed row -> the read rejects with a typed error. Negative - untouched rows read back identically.

---

## Enhancement pass summary

| ID | Disposition |
| --- | --- |
| F-06-1 | Confirmed (`snapshot-storage.ts:239`, `migrations.ts:192-204`); ordering collision with schema-version-migration-gate FB11-M1 noted |
| F-06-2 | Confirmed (`snapshot-storage.ts:72-73,184,203`) |
| F-06-3 | Confirmed (`snapshot-storage.ts:336-342`) |
| F-06-4 | Confirmed (`run-store.ts:1076-1124`) |
| F-06-5 | Confirmed (`snapshot-storage.ts:266-284` vs `328-350`) |
| NEW-01 | New Low: normalized tick columns are not authenticated |

Counts: confirmed 5, corrected 0, invalidated 0, superseded 0, needs-runtime 0,
new 1. Fixed setup: seed 42, current ruleset, "standard diversified farm",
365 days; runtime not re-probed.
