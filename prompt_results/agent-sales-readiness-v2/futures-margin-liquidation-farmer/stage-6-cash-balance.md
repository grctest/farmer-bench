# Stage 6 — Cash balance

WORKS: balanced postings verified for profit, partial loss and loss beyond margin..

## What works

- `futuresSettlementEntries` returns margin release, cash back `max(0, margin+P&L)`, P&L to `other_income`/`marketing`, and any unpaid loss to `accounts_payable` (`market-system.ts:918-960`); `postLedgerEntry` rejects unbalanced postings (`ledger.ts`).
- `close_position` and `settleExpiredFutures` resync cash from the ledger (`tools/registry/markets.ts:1019-1033`; `market-system.ts:1498-1510`).

## What is broken or missing for an AI agent

- Finance composer never receives these entries as inputs: market-system posts directly to the ledger (`market-system.ts:1000-1012,1498-1510`) while `createFinanceSystem` runs its own night passes (`finance-system.ts:90-151`). The prompt expectation that the finance system "receives" them is not met, though the ledger remains balanced.

## How to fix

- Document the ledger as the single receiver, or route market postings through a named finance-system hook if the architecture requires it.

## Evidence

- Source-verified: `market-system.ts:918-960,1000-1012,1498-1510`; `finance-system.ts:90-151`.
- Runtime-probed entries: margin 4000/P&L +1000 → debit cash 5000, credit margin 4000, credit other_income 1000 (balanced 5000/5000); 4000/−6000 → credit margin 4000, debit marketing 6000, credit AP 2000 (6000/6000); 4000/−2000 → debit cash 2000, credit margin 4000, debit marketing 2000 (4000/4000).

Lens: Initial and maintenance margin, mark-to-market P&L and forced liquidation must post balanced cash.

Persona: Seed-1 agent opening a hedged futures position, posting initial margin, watching mark-to-market P&L and surviving or suffering a maintenance call.
