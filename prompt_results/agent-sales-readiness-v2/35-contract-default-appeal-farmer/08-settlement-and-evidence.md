# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** The pieces that would settle are real and balanced: the haircut posts `paidCents` to cash with the contract receivable zeroed (`marketing-contracts.ts:855-915`), a collection (if any) posts cash/marketing (`:326-375`), and the appeal posts a fee and restores standing.
- **source-verified** Buyer standing is a real NAV-adjacent state (it changes prices and access) even though reputation is explicitly not valued into NAV (`reputation.ts:1-4`).

## What is missing for an evidence claim

- **source-verified** In a fixed-seed year no buyer default can occur (the marker has no writer), so the haircut, collection delay and appeal never land. The mechanic is dormant, not cosmetic-by-zero-value: the code would pay if triggered.
- **source-verified** No runtime probe was run in this session.

Verdict: NOT-READY for this lens: the end-to-end default/appeal value flow is unreachable in a season.
