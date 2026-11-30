# Gate 03 — Progressive and bounded

Gate 3 requires that aging, grade decay, moisture dockage, standing drift and debt worsen under published clamps with integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Discount bound | Canonical grade discounts bound payable haircuts in integer cents | `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` |
| Fallback bound | Unknown and downgraded labels fall back to a bounded default | `src/farmbench/engine/market-sale-paths.ts#DEFAULT_GRADE_DISCOUNT` |
| Specialty clamp | Specialty discounts clamp so gross cannot erase to zero incorrectly | `src/farmbench/engine/specialty-contracts.ts#clampSpecialtyDiscountCents` |
| Moisture dock | Moisture dockage and disposition bound wet-lot value | `src/farmbench/engine/elevator.ts#assertLotSaleable` |
| Standing drift | Delivery-miss penalties accumulate under published caps | `src/farmbench/engine/market-system.ts#DELIVERY_MISS_PENALTY_CENTS_PER_BU` |
| Reputation bound | Reputation multiplier bounds standing-driven pricing | `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` |
| Quality price | Quality-adjusted price bounds grade decay | `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents` |
| Auction fee | Auction fees schedule bounded deductions | `src/farmbench/engine/livestock-processing.ts#auctionFeeSchedule` |
| Overdraft bound | Overdraft and interest accrue under published rules | `src/farmbench/engine/credit.ts#applyOverdraftDistress` |
| Integer | All settlements use integer cents and quantities | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass

Evidence class: source-verified
