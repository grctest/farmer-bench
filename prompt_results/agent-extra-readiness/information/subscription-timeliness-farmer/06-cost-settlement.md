# Stage 6 — Cost settlement

Question: is the visit cost a real cash debit and not merely displayed?

## What works

- `info-advice.ts` posts debit `professional_fees` / credit `cash` through `src/farmbench/engine/ledger.ts#postLedgerEntry` for `visitCostCents > 0`, then recomputes `finance.cashCents` with `accountBalanceCents` (source-verified, lines ~628–647). A waived read posts nothing.
- `subscribe` charges `offer.costCents` with `payCash` and adds `setupOwnerHours` to wellbeing (`src/farmbench/tools/registry/info-economy.ts` lines ~554–573).

## What is broken or missing

- A subscription is prepaid for 365 days but its full cost is expensed immediately to `professional_fees`; no prepaid-expense asset or daily amortisation exists, so the balance sheet never carries the unexpired service value (F2).

## Evidence

- Source-verified: `info-advice.ts` ledger branch; `info-economy.ts` subscribe handler; `info-common.ts#payCash`.
