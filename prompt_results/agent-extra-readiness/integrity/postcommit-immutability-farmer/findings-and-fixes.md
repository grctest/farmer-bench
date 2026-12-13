# Findings and fixes (ranked)

Counts: **Critical 0, High 0, Medium 0, Low 3.** All findings are source-verified (file:line + live-caller chain); runtime was **not re-probed**. No path was found that rewrites a committed ledger posting or event.

## P-01 (Low) Post-commit change detection throws an untyped error

- Evidence class: source-verified.
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` (190-201, 209-220); caller `writeSnapshotImpl` (`snapshot-storage.ts:68`) via `commitPhase` (`run-store.ts:1192-1202`).
- Why: a changed posting/event throws `new Error('... changed after commit')` - not a `FarmBenchError`/`HarnessError`/`PersistedDataError` - and the message omits the run id. `lat.md/error-model.md` expects harness faults to be typed bounded records, and the read-side counterpart already throws `PersistedDataError('ROW_HASH_MISMATCH')`.
- Exact fix: throw `new HarnessError('POST_COMMIT_MUTATION', ...)` (or a `PersistedDataError` with a new code) including `runId`, entity kind and id; add the code to `ERROR_CODES`/`ERROR_MESSAGES`.
- Regression: positive - a re-persist with altered content throws the typed error with the run/posting named; negative - identical re-persist is a no-op.

## P-02 (Low) Legacy ledger/event rows with a null row hash are accepted unverified

- Evidence class: source-verified.
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#parseHashedRow` (232-249); `src/farmbench/persistence/run-store.ts#readEventEvidenceWithSeqImpl` (874-900); migration v10 (`migrations.ts:197-198`).
- Why: when `row_hash` is null the decoded payload is returned without verification, and v10 only adds the column - there is no backfill - so rows written before v10 stay unverified indefinitely. Documented as "a null digest marks unverified legacy data" (`lat.md/persistence.md#Canonical state and persistence`), but an integrity check that silently skips is a residual risk for archived evidence.
- Exact fix: backfill `row_hash` for null rows during migration (or on first verified read and write it back), or surface the unverified status in the result/evidence record.
- Regression: positive - a legacy-null row is either rejected or reported as unverified; negative - a v10 row verifies unchanged.

## P-03 (Low) Replay convergence is only guaranteed for identical replay; hashes are unkeyed

- Evidence class: source-verified.
- File/symbol: `src/farmbench/persistence/run-store.ts#truncateRunAfter` (watermark reset at 1103) with retained content-addressed rows (`lat.md/persistence.md#Run store`); `persistLedgerAndEvents` (190-201); unkeyed `sha256HexUtf8` digests (`snapshot-storage.ts:186,205`).
- Why: after truncation the posting sequence rolls back with state, so a divergent replay can mint the same `POST-` id with different content and is rejected as "changed after commit" - correct for immutability, but the docs say a re-run "converges" without qualifying identical replay. Separately, because the hashes are unkeyed and stored beside the data, a database-level attacker can rewrite payload and hash consistently; tamper evidence then relies on an external trusted reference (manifest/result record).
- Exact fix: document the identical-replay requirement (or namespace posting ids per attempt), and sign or externally anchor the archive root for adversarial tamper evidence.
- Regression: positive - two runs of the same transcript converge; negative - a divergent replay fails with a clear message.

## Verified strengths (no finding)

- Ledger and event inserts never update (`ON CONFLICT DO NOTHING`, `snapshot-storage.ts:164-183`), and a differing payload/hash is rejected on re-persist (`:190-201`, `:209-220`).
- Read paths verify per-row digests and throw `ROW_HASH_MISMATCH` (`parseHashedRow`, `:232-249`).
- Snapshot rows verify `state_hash` and run the invariant hub (`:328-350`).
- The only in-place posting edits annotate postings appended in the same call (`crop-plan.ts:33-49`, `agronomy.ts:753-769`).
