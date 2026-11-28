# Stage 3 — Row parsing

`lat.md/provenance-integrity.md#Snapshot integrity` says readers re-derive hashes rather than trust stored rows.

**What works (`source-verified`).** `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (`:328-350`) canonicalizes the decoded state, recomputes `sha256HexUtf8`, throws `PersistedDataError('STATE_HASH_MISMATCH', …)` on mismatch (`:337-342`), then runs `assertStateInvariants` (`:343-348`). `parseHashedRow` (`:233-248`) throws `ROW_HASH_MISMATCH` for ledger/event rows.

**What is broken/missing (`source-verified`).** Both parsers skip comparison when the stored digest is NULL: `parseSnapshotRow` only compares when `stored !== null` (`:336-337`), and `parseHashedRow` returns decoded data unchanged when `row_hash` is null (`:238-239`). `tests/unit/persistence/integrity.test.ts` source-specifies legacy NULL tolerance (`committed-artifact`). See F1 and F4.

**Fix.** Reject NULL `state_hash`/`row_hash` at schema v10+ and tag genuine legacy rows explicitly during migration. See F1 and F4 in `findings-and-fixes.md`.
