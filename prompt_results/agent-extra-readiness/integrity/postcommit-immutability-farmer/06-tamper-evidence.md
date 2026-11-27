# Stage 6 — Tamper evidence

**Design claim.** `lat.md/provenance-integrity.md#Snapshot integrity` / `lat.md/persistence.md`: an altered row fails integrity verification rather than being silently accepted.

**Source-verified mechanisms.**
1. *Snapshot-level:* `parseSnapshotRow` (`snapshot-storage.ts:328-350`) recomputes SHA-256 over canonical state and throws `STATE_HASH_MISMATCH` on difference (`:337-342`). Every snapshot read entry point calls it (`run-store.ts:374,568,599,887`).
2. *Row-level:* `parseHashedRow` (`snapshot-storage.ts:233-248`) decodes `payload_json`, recomputes `sha256HexUtf8(canonicalStringify(decoded))`, and throws `PersistedDataError('ROW_HASH_MISMATCH', …)` when the stored digest differs (`:241-246`). `readLedgerRows`/`readEventRows` map every row through it (`:267-284`), exposed as `readLedgerEvidence`/`readEventEvidence` (`run-store.ts:571-576`).
3. *Write-level:* the conflict branch throws on an at-id rewrite (`:195-201`, `:214-220`).

**What works.** On a v10 store, both whole-state tampering and per-row tampering fail closed with typed errors and stop the read/commit. `tests/unit/persistence/integrity.test.ts:61-95` is the source-level specification of the mismatch behavior; `:97-150` covers invariant failure.

**What is broken/missing.** `parseHashedRow` returns `decoded` immediately when `row_hash` is null (`:238-239`). Migration v10 (`migrations.ts:192-204`) only executes `ALTER TABLE ledger/events ADD COLUMN row_hash TEXT` and creates dedup indexes — it does **not** backfill hashes for the rows written by earlier versions. `backfillNormalizedRecords` (`run-store.ts:956-972`) writes those rows at v3, before `hasRowHashes` is true (`:163`), so they are inserted without digests; later `persistLedgerAndEvents` conflict handling skips them because `existing.row_hash === null`. Result: a store upgraded from pre-v10 has ledger/event rows that are permanently unverifiable and rewritable in place without detection. This is the one genuine immutability defect in the lens.

**Fix.** Add a `backfillRowHashes(db)` invoked from `migrate()` alongside `backfillStateHashes`/`backfillOpeningStates` (`run-store.ts:824-834`) that recomputes `row_hash` for every null-hashed ledger/event row, and make `parseHashedRow` reject null digests when `readSchemaVersion(db) >= 10`.

**Evidence class:** source-verified. No runtime probe run.
