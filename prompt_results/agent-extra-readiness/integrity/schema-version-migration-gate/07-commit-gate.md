# Stage 7 — Commit gate

Does a legacy or future store block a commit?

**What works (`source-verified`).** A handle cannot be obtained for a future or (read-only) legacy store because `openRunStore` gates first (`run-store.ts:299-304`); writable legacy stores are migrated before the handle is returned, so commits always run at the current version.

**What is broken/missing (`source-verified`).** `persistLedgerAndEvents` uses lower-bound checks only (`>= 5`, `>= 10` at `snapshot-storage.ts:149,163`), not an upper bound; `commitPhaseImpl` (`run-store.ts:1150`) does not re-assert the version. An external DB edit raising `user_version` after handle creation would not be rejected mid-session. See F4.

**Fix.** Assert `version <= MIGRATIONS.at(-1)!.version` at each commit (and `=== latest` for writers). See F4 in `findings-and-fixes.md`.
