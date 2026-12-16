# Stage 6 — Cost and NAV

Question: is lay-up cost settled and balanced against damage avoided?

## What works

- **source-verified** both lay-up paths post a balanced `repairs` debit / `cash` credit for 8,500c and recompute `finance.cashCents` from the ledger; no value is minted.
- **source-verified** avoided cold-soak loss preserves condition, and condition drives `resaleValueCents` (through `withRecomputedResale`), so the benefit reaches NAV.
- The benefit is therefore comparable: one 8,500c fee vs. the resale loss from a winter of exposure.

## Gaps

- The fee is flat per machine regardless of machine value or size; a 50,000c implement and a 5,000,000c combine pay the same.
- The avoided loss is never reported, so the agent cannot do the comparison the mechanic implies.

## Fix

- Scale the fee by machine full-condition value (published band), and publish
  `avoidedColdLossCents` on the lay-up result from the same cold-soak helper.
