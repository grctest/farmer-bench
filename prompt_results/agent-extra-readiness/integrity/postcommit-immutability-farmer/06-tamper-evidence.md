# Stage 6 - Tamper evidence

Check that an altered row fails integrity verification rather than being silently accepted.

## What works

- A ledger/event row whose payload changed but whose stored `row_hash` did not fails with `PersistedDataError('ROW_HASH_MISMATCH')` on read (`snapshot-storage.ts#parseHashedRow`, `:232-249`; `readEventEvidenceWithSeqImpl`, `run-store.ts:880-900`). The read throws - nothing is returned.
- A snapshot whose state changed fails `STATE_HASH_MISMATCH` (`snapshot-storage.ts:335-342`).
- A rewritten row at the same id is caught at the next persistence attempt (`snapshot-storage.ts:190-201`).
- Archive verification recomputes the tree root (`lat.md/provenance-integrity.md#Archive roots`), and `verifyRunManifest` re-checks state and catalog hashes (`run-manifest.ts:77-94`).

## What is missing

- `P-02` (Low): rows written before schema v10 have `row_hash = NULL` and are accepted unverified forever - migration v10 only adds the column (`migrations.ts:197-198`) and there is no backfill. `lat.md/persistence.md#Canonical state and persistence` documents this as "a null digest marks unverified legacy data", so it is a known residual, not a surprise.
- `P-03` (Low, threat-model note): the hashes are unkeyed SHA-256 stored beside the data they cover. A party with write access to `run.sqlite` can rewrite payload **and** hash consistently; detection then depends on an external trusted reference (the archive manifest/result record). The docs' "tamper-evident" claim is correct for accidental corruption and for comparison against a trusted copy, not for an unkeyed attacker with database access.

## Exact fix

Backfill row hashes for legacy rows during migration (or mark the store as unverified in its result record), and type the write-path error (`P-01`). For real adversarial tamper evidence, sign the archive root or store the manifest hash outside the run directory.

## Verdict

Integrity failures block the read; legacy rows are the exception.
