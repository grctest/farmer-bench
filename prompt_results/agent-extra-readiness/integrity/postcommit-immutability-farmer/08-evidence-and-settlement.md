# Stage 8 — Evidence and settlement

**Design claim.** A fixed-seed 365-day year should show committed rows immutable; the audit must distinguish enforcement from notice-only logging.

**Source-verified settlement path.** A day's mutations flow through tool handlers → `phase-advance.ts#advanceSessionPhase` → `session-commit.ts#commitSessionPhase` (`phase-advance.ts:147,185`; `session-commit.ts:84-117`) → `run-store.ts#commitPhaseImpl` (`:1137-1169`, single `db.transaction`) → `writeSnapshotImpl` (`:1160`) → `persistLedgerAndEvents` (`snapshot-storage.ts:68`). A rewrite attempt at an existing posting/event id throws inside that transaction (`snapshot-storage.ts:199,218`), so neither the snapshot row, the ledger/event row, nor the watermark is committed. Reads then re-verify every row (`:233-248`, `:328-350`). This is enforcement, not an advisory record.

**Season-level evidence available in source.**
- `tests/unit/persistence/integrity.test.ts:185-241` specifies append-only postings/events and watermark equality after successive `commitPhase` calls.
- `tests/unit/persistence/integrity.test.ts:61-150` specifies STATE_HASH_MISMATCH and invariant rejection on tampered reads.
- `tests/unit/persistence/run-store.test.ts:454` covers a phase commit rolling back a failed event write.
- `README.md:3-5` documents the fixed-seed 365-day reference result and `bun run reference:check`, but that is a published artifact check, not a live immutability probe.

**What works.** The immutability guarantee is live at both write and read boundaries and is atomic with the phase commit. The prompt's suspected "silently accepted or only logged" seam is **not** present on fresh v10 stores.

**What is broken/missing for an agent.**
1. No public tool exposes state/row hashes or watermarks (Stages 1, 7), so the agent cannot *observe* immutability — only stumble into a thrown `BANKRUPT`-style error on a rewrite attempt.
2. Migrated pre-v10 rows remain unverifiable (Stage 6) — a real correctness gap in long-lived stores.
3. Pre-watermark in-place mutation is not write-checked (Stage 5).
4. **Probe blocker:** `bun` is not installed in the audit shell, so no `--seed 1` dispatcher run or `bun test` execution was performed; all conclusions are source-verified static traces.

**Settlement verdict.** Mechanism works end-to-end in source; agent observability and legacy-row coverage are incomplete. See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked fixes.

**Evidence class:** source-verified. No runtime probe run.
