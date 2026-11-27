# Stage 8 — Evidence and settlement

**Design claim.** A fixed-seed 365-day year should show cursors advancing once; rollback or replay rescan must not drop records.

**Source-verified settlement chain.** `phase-advance.ts:147,185` → `commitSessionPhase` (`session-commit.ts:84`) → `store.commitPhase` (`run-store.ts:491-514`) → `commitPhaseImpl` (`:1137-1169`, one `db.transaction`) → `writeSnapshotImpl` (`:1160`) → `persistLedgerAndEvents` (`snapshot-storage.ts:68,142-230`) → `writeWatermarks` (`:222-229`). Cursor advance is inside the same transaction as the row append, so a failed append cannot leave a half-advanced cursor. Rollback is also one transaction (`truncateRunAfterImpl:1035-1082`) and resets both cursors to 0; the next commit re-appends idempotently.

**What works (source-verified).** Exactly-once advance on the success path; atomic append+cursor; no loss on rescan. `tests/unit/persistence/integrity.test.ts:185-241` is the in-repo specification of this contract. The suspected "rollback/replay rescan may drop records" seam is not present in the traced code.

**What is broken/missing for an agent.**
1. Cursors are invisible to the persona — no observation field or tool (Stages 1-2).
2. `commitSessionPhase` does not advance ledger/event cursors; under `nightly` mode they lag by design, and the `lat.md/runner-internals.md` wording is misleading (Stage 3).
3. Rollback resets cursors to 0 globally, forcing a full rescan and leaving rolled-back evidence rows in place (Stage 6).
4. **Probe blocker:** `bun` is unavailable; no `--seed 1` dispatcher probe or test execution was performed. All statements are static traces and cited test source.

**Settlement verdict.** Mechanism works end-to-end in source; observability, cursor-granularity on rollback, and doc precision are the remaining gaps. See [findings-and-fixes.md](findings-and-fixes.md).

**Evidence class:** source-verified. No runtime probe run.
