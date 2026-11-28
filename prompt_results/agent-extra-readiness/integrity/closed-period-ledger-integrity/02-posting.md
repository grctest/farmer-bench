# Stage 2 — Posting

Does `postLedgerEntry` validate debits = credits before mutating state?

**What works (`source-verified`).** `src/farmbench/engine/ledger.ts#postLedgerEntry` (`:141-168`) rejects a closed ledger (`:147-151`), validates entries (non-empty, known accounts, positive amounts, no repeated accounts) and checks the new posting's debit-credit balance (`:164-168`) before returning a new state. It has 84 live caller modules under `src/farmbench/engine/` (night finance wrappers included), matching `lat.md/finance.md#Ledger`.

**What is broken/missing (`source-verified`).** The function validates the *new posting's* balance but assumes the base ledger is already balanced (F4); a hand-built malformed base could accept a balanced posting on an unbalanced ledger.

**Fix.** Call `assertLedgerBalanced(ledger)` at entry in validation mode. See F4 in `findings-and-fixes.md`.
