# Stage 2 — Posting

**Design claim.** `lat.md/finance.md#Ledger`: `postLedgerEntry` rejects unbalanced postings; source should validate debits==credits before mutating state.

**Source-verified implementation.** `src/farmbench/engine/ledger.ts#postLedgerEntry` (`:141-200`):
1. `if (ledger.closed === true) throw TypeError('ledger period closed at tick … rejects further postings')` (`:147-151`) — **before** any mutation;
2. `validateEntries(entries)` (`:152`, helper `:398-417`) requires ≥2 entries, known unique accounts, positive safe-integer amounts;
3. sums debits/credits and throws `ledger posting is not balanced: debits X != credits Y` if they differ (`:153-168`);
4. only then maps accounts with `assertSafeInteger` (`:170-188`) and returns a new ledger with an appended `POST-######` posting (`:190-199`).

The function is pure/immutable — it returns a new object and never mutates the input ledger. Live callers are pervasive across engine systems and tool handlers (grep shows `workforce.ts:281,1005`, `finance-credit.ts:360,901,957,1094`, `field-work.ts:753,975`, `carry-over.ts:611`, `financial-lifecycle.ts:96,113,175,262`, etc.).

**What works.** No subsystem can mint or lose cents by forgetting a contra leg: balance is checked at the single posting choke point before state changes. The suspected "unbalanced posting silently accepted" seam is not present.

**What is broken/missing.** `postLedgerEntry` assumes the *input* ledger is already globally balanced; it only checks the new posting's own balance and account totals via `assertSafeInteger`. A caller that constructs a malformed `LedgerState` directly (e.g. hand-built account totals) can pass a balanced posting on an unbalanced base — `assertLedgerBalanced` is the separate global check (Stage 3).

**Fix.** Optionally call `assertLedgerBalanced(ledger)` at the start of `postLedgerEntry` in debug/validation mode, or document the precondition explicitly in the helper's contract.

**Evidence class:** source-verified. No runtime probe run.
