# Stage 3 — Balance check

Question: trace `assertLedgerBalanced`; is it invoked on every posting path, not just in tests?

## What works

- `assertLedgerBalanced` checks global debit/credit equality, re-validates every posting entry, checks once-key uniqueness and reconciles the journal to the account totals (source-verified, lines 438–500).
- Live callers: `postLedgerEntry` on every posting (line 264), `closePeriod` (line 614), the invariant hub (`src/farmbench/engine/state/invariants.ts#assertLedger`, line 1153), and the scripted runner after each year (`src/farmbench/runner/scripted.ts` line 1381).

## What is broken or missing

- Nothing; it is on the only writer path and in the hub.

## Evidence

- Source-verified: `ledger.ts`; `invariants.ts` line 1153; `scripted.ts` line 1381.
