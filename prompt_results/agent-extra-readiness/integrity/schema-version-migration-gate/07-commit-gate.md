# Stage 7 — Commit gate

**Design claim.** The prompt asks whether committing a session phase is blocked on a legacy or future store.

**Source-verified chain.** `runner/phase-advance.ts:147,185` → `session-commit.ts#commitSessionPhase:84` → `ToolSession.persistence.store.commitPhase` → `run-store.ts#commitPhaseImpl:1137-1169`. The store handle is created by `openRunStore`, which has already migrated (writable) or rejected (future) the DB (`run-store.ts:295-304`). Therefore:
- a legacy writable store is migrated to v10 before `commitPhase` is callable;
- a future store fails at `openRunStore` with `RangeError`, so no session can be created against it;
- a read-only handle has no `commitPhase` method (the `RunStoreReader` slice documented at `persistence-formats.md:83`).

Writes that call `persistLedgerAndEvents` also consult `readSchemaVersion(db)` again at commit time (`snapshot-storage.ts:149,163`) to choose watermarked/hashed SQL, so a mid-session schema change cannot silently change the SQL shape (it would simply be read anew).

**What works.** The commit gate is enforced by construction through the store handle; no normal commit path can touch an unsupported schema.

**What is broken/missing.** `assertCurrentSchema` is not re-run on every commit — only `readSchemaVersion` is consulted for SQL selection. If another process changed `user_version` to a future value after the handle was opened, `persistLedgerAndEvents` would see `version > 10` and simply treat it as "hasWatermarks/hasRowHashes true" rather than rejecting. The store has an exclusive writer lock (`persistence-formats.md#Run directories and locks`), but a raw external DB editor could do this.

**Fix.** Re-assert `version <= latest` (or `=== latest`) at the top of `persistLedgerAndEvents`/`commitPhaseImpl`, not just `>= 5`/`>= 10`.

**Evidence class:** source-verified. No runtime probe run.
