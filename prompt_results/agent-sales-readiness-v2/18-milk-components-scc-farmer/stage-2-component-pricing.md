# Stage 2 — Component pricing

Question: do butterfat and protein units actually change the payable amount?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Component price | `dairy-operations.ts#milkSettlementMultiplier` (1089) | `adjustmentCents = protein + butterfat adjustment` (1108-1110); `componentMultiplier = 1 + adjustment/ClassIIIbase` clamped 0.7-1.25 (1111-1115). | source-verified |
| Protein adjustment | `calibrated-livestock.ts#proteinPriceAdjustmentCentsPerCwt` (255-260) | Cents/lb per point over the 3.0% base. | source-verified |
| Butterfat adjustment | `calibrated-livestock.ts#butterfatPriceAdjustmentCentsPerCwt` (263-275) | Cents/lb per point over the 3.8% base. | source-verified |
| Wrapper | `dairy-operations.ts#milkComponentPricing` (1204-1246) | Returns component multiplier, SCC discount, net multiplier. | source-verified |
| Applied to cash | `registry-livestock-sales.ts:1113-1117` | `revenueCents = milkSettlementValueCents(baseRevenueCents, milkPricing.netMultiplier)`. | source-verified |
| Lot truth wins | `registry-livestock-sales.ts:1046-1058` | Collected lot's frozen multiplier overrides herd re-derivation. | source-verified |

## Trace

Butterfat and protein both enter `adjustmentCents`, which shifts `componentMultiplier`, which is
multiplied into the net multiplier and applied to the base revenue. A higher test therefore pays
more and a lower test pays less, bounded to 0.7-1.25 so a component claim cannot mint.

## Verdict: Functional
