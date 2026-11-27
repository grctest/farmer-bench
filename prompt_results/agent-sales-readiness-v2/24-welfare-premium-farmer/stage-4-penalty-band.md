# Stage 4 — Penalty band

The agent needs a score below 50 to apply a real penalty at settlement, not just a label. **Partly works:** the penalty is real on `sellLivestockProduct` and `send_to_processing`, but auction/cull paths ignore it and no welfare violation is recorded on a sub-50 sale.

## What works

- `welfarePremiumMultiplier` returns `0.9 + (score/50) × 0.1` for scores below 50 (`src/farmbench/engine/livestock-welfare.ts:67-72`), so a score of 0 pays 0.90 and a score of 49 pays ≈0.998. This is a cash multiplier, not a label.
- `sellLivestockProduct` multiplies it into `baseRevenueCents` at `src/farmbench/tools/livestock/registry-livestock-sales.ts:704-710` and posts real cash/receivables at `:843-896`; `send_to_processing` prices via `deliveryAcceptance.priceMultiplier` (which includes the same helper) at `src/farmbench/tools/registry/markets.ts:1112-1115`. [[lat.md/enterprise-economics#Chains and sale paths]]
- The sale result reports `welfareScore` and `welfareMultiplier` (`registry-livestock-sales.ts:933`), making the penalty auditable after the fact.

## What is broken or missing for an AI agent

- **F-05:** `auctionSale`/`cullSettlementCents` (`src/farmbench/engine/livestock-processing.ts:221-275,309-401`) price with commission, shrink and `transportPayoutMultiplier` but no `welfarePremiumMultiplier`; the auction/cull tool handlers therefore pay the full price to a sub-50 herd.
- **F-02:** `recordWelfareViolation` has no callers, so a sub-50 sale records no buyer-visible breach even on the routes that do apply the penalty.
- `transportWelfare` (`livestock-welfare.ts:285-330`) has its own poor-condition penalty (0.9 and shrink), which can compound or mask the welfare-band penalty depending on channel; the agent sees only the final `payoutMultiplier`. [[lat.md/community-welfare#Counterparty reputation]]

## How to fix

1. Apply `welfarePremiumMultiplier` in all four livestock outlets, including auction/cull, and echo the band in each result.
2. Call `recordWelfareViolation` on any sub-50 sale and apply a standing delta via `recordSaleReputation`.
3. Add a seed-1 test: the same herd at score 49 and score 66 must produce different `revenueCents` on every channel. [[lat.md/validity#Calibration and performance]]

## Evidence

`src/farmbench/engine/livestock-welfare.ts:65-81,285-330`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:704-710,843-896,933`; `src/farmbench/tools/registry/markets.ts:1112-1115`; `src/farmbench/engine/livestock-processing.ts:221-275,309-401`. Probe unavailable (shared-mount EIO), see folder README.
