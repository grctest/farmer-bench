# Stage 6: Contract settlement

**Auditor question.** Check settleDueForwardContracts; does a defaulting buyer fail to pay?

## Design claim

A defaulted/blacklisted buyer should not settle a forward delivery.

## Source-verified evidence

`engine/marketing-contracts.ts#settleDueForwardContracts` (`:754`) is called from `engine/market-system.ts:322` on Night settlement. It applies `BUYER_DEFAULT_HAIRCUT_PCT` recovery to collection losses, calls `recordDefaultReputation` (`:941`), and gates due contracts with `buyerStandingBlock(next, contract.buyer)` at `:1019` — a blacklisted buyer is skipped before any payment. `settleDueCollections` (`:settleDueCollections`) collects receivables with the published haircut.

## Runtime / artifact evidence

Source-verified Night caller; no default settlement occurred in the seed-1 year.

## Verdict

**WORKS — default blocks payment and books a haircut.**

## Fix

None.

