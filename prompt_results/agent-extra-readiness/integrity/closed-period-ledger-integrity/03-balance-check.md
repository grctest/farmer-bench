# Stage 3 — Balance check

Is `assertLedgerBalanced` invoked on live posting/settlement paths, not just tests?

**What works (`source-verified`).** `src/farmbench/engine/ledger.ts#assertLedgerBalanced` (`:223-253`) is a live invariant: imported by `src/farmbench/engine/state/invariants.ts` (`:987`), by `facade.ts` (`:303-309`) via `assertStateInvariants`, and by `parseSnapshotRow` (`snapshot-storage.ts:343-348`). Every persisted read and every phase settlement therefore re-checks global balance. `lat.md/invariants.md#Invariant hub` matches.

**What is broken/missing.** No live *posting* path calls `assertLedgerBalanced` directly before mutating — global balance is checked only at settlement/read boundaries. See F4.

**Fix.** Add the entry check in `postLedgerEntry` as defense-in-depth. See F4 in `findings-and-fixes.md`.
