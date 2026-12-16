# Stage 4 — Trial balance

Question: trace `trialBalanceCents`; does it reflect the settled postings the agent sees?

## What works

- `src/farmbench/engine/ledger.ts#trialBalanceCents` maps the chart of accounts to `accountBalanceCents` (normal-direction balances), so it is derived from the same journal as settlement (source-verified, lines 531–539).
- Live callers are the `close_period` result and the `get_balance_sheet` read (`finance-tax.ts` lines 432 and 459), so the agent's view consumes it.

## What is broken or missing

- After a close, later postings in the same year change the trial balance while `periodStatus.closed` stays true for that year (F1) - the view is honest (it also shows `postable`), but "closed" is ambiguous.

## Evidence

- Source-verified: `ledger.ts` lines 531–539; `finance-tax.ts` lines 425–475.
