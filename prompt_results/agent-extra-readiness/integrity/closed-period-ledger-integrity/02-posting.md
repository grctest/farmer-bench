# Stage 2 — Posting

Question: trace `postLedgerEntry`; does it validate debits equal credits before mutating state?

## What works

- `src/farmbench/engine/ledger.ts#postLedgerEntry` rejects a closed ledger at or before `closedAtTick` (checked before the once-key short-circuit), validates entries with `validatePostingEntries` (at least two entries, positive safe-integer amounts, known accounts, no duplicate account directions), appends a monotonic `POST-######` posting, and calls `assertLedgerBalanced(next)` before returning the new ledger (source-verified, lines 150–270).
- It returns a new immutable ledger; it never mutates the input. `onceKey` postings short-circuit idempotently.
- All money movement funnels here (tools, Night passes, consultation, markets, credit).

## What is broken or missing

- Nothing; an unbalanced posting cannot produce a new ledger.

## Evidence

- Source-verified: `ledger.ts` lines 150–270, 659–700.
