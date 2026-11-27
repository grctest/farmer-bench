# Stage 2 — Posting commit

**Design claim.** `lat.md/persistence-formats.md#Snapshot storage module`: `persistLedgerAndEvents` appends only records newer than the watermark and rejects any post-commit edit.

**Live caller chain (source-verified).**
`src/farmbench/runner/phase-advance.ts#advanceSessionPhase` → `session-commit.ts#commitSessionPhase` (`:84`) → `ToolSession.persistence.store.commitPhase` → `run-store.ts#commitPhaseImpl` (`:1137`) inside `db.transaction(...)` (`:1150`) → `writeSnapshotImpl` (`:1160`) → `persistLedgerAndEvents` (`snapshot-storage.ts:68`). The same helper is reached from `run-store.ts#createRun` (`:322-339`), `#writeSnapshot` (`:484-488`) and the v3 migration backfill `backfillNormalizedRecords` (`:956-972`).

**What it does.** For each posting at index ≥ watermark it canonicalizes the posting (`canonicalStringify`, `:185`), computes `sha256HexUtf8` (`:186`), and inserts with
`INSERT INTO ledger (run_id, posting_id, tick, payload_json, row_hash) … ON CONFLICT (run_id, posting_id) DO NOTHING` (`:164-167`). On `result.changes === 0` it reads the stored row and compares **both** `payload_json` and `row_hash`; on a difference it throws `ledger posting ${id} changed after commit` (`:190-201`). The watermark is written only after all rows are appended (`:222-229`). The whole chain runs inside the `commitPhaseImpl` transaction, so a rejected rewrite aborts the phase commit with the row append.

**What works.** Append-only inserts are content-addressed, idempotent under retry/reflection, and a conflicting same-id posting with different content is a hard error, not a notice. Stored content is fixed at commit.

**What is broken/missing.** The equality guard is skipped when the existing row has a NULL `row_hash` (`:196-198` checks `existing.row_hash !== null` before comparing). Under schema v10 every freshly inserted row gets a hash, but migrated legacy rows do not (see `06-tamper-evidence.md`). Also, the comparison only covers rows at index ≥ watermark (see `05-mutation-probe.md`).

**Fix.** In the conflict branch, treat `existing.row_hash === null` as a mismatch (or compute and `UPDATE` the missing hash before comparing), and remove the hash-null exemption once the store is at v10.

**Evidence class:** source-verified. No fixed-seed probe run (bun unavailable).
