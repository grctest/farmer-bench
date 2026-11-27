# Stage 7 — Ledger reconciliation

## Question

Do cash and `other_income` move exactly once for the record?

## Evidence

- **Source-verified:** all three paths post `cash` debit / `other_income` credit through `src/farmbench/engine/ledger.ts#postLedgerEntry:141-199` and recompute `finance.cashCents` from `accountBalanceCents(ledger,'cash')` (explicit `:1657`, `expireEcosystemRecordsForState:538`, lifecycle `:315-325`).
- **Runtime-probed:** explicit-first paid 180,000¢ with `postingDelta:1` and ledger cash matched; Night-first paid 10,000¢ with `nightPostingDelta:1`; subsequent paths `0` postings. Direct `assertLedgerBalanced`/cash equality check is source-verified in the sibling ledger audit (`out-integ.json`).

## Verdict

**Works.** No finding at this stage.
