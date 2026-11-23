# Stage 4 — Penalty band

A score below 50 does apply a real, graded haircut to cash on the two live sale paths, so this is not merely a label. However, a second, unrelated flat −10% curve exists on the processor-delivery branch, and the auction/cull channels apply no welfare haircut at all. Low scores also do not create a welfare violation or lower buyer standing at an ordinary sale, so the "penalty" is narrower than the docs imply.

## What works

- `welfarePremiumMultiplier` returns `round((0.9 + score/50 * 0.1) * 1000)/1000` for scores below `WELFARE_MINIMUM_STANDARD` (`src/farmbench/engine/livestock-welfare.ts:65-70`), i.e. 0.900 at 0 and 0.998 at 49; 50–64 is exactly 1.0 (`:71-78`). This is a real multiplier, not a band label.
- `sellLivestockProduct` folds that multiplier into `baseRevenueCents` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:551-557`) and posts the reduced amount to `cash`/`livestock_sales` (`:643-671`). A sub-50 flock therefore receives less cash than a 50–64 flock for the same catalog price and quantity.
- `send_to_processing` does the same on the receivable path (`src/farmbench/tools/registry/markets.ts:1521-1526,1544-1572`), and the Night market pass collects the reduced amount (`src/farmbench/engine/market-system.ts:642-699`). [[lat.md/events-markets#Markets and prices]]
- `processorDeliveryAcceptance` independently applies `welfarePremium = -0.1` below its `DELIVERY_WELFARE_FLOOR = 50` and returns `priceMultiplier = 1 - 0.1 - weightPenalty` (`src/farmbench/engine/livestock-processing.ts:28,366-373`); `manageLivestockDepth` multiplies it into the receivable (`:497-500` at `registry-livestock-depth.ts`), so a low score there costs a full 10% and can be rejected outright (`:462-468`).

## What is broken or missing for an AI agent

- **Two incompatible penalty curves.** The documented premium helper gives a graded 0.9–1.0 haircut (`livestock-welfare.ts:65-70`); the processor gate gives a flat 0.9 (`livestock-processing.ts:369-371`) while also marking the load `accepted: false` (`:341-343,353`). Which one an agent suffers depends on the verb it chooses, not on the score. [[lat.md/livestock-systems#Movement, processing, and reportables]]
- **No haircut on the other channels.** `manage_livestock action=sell` uses only `transport.payoutMultiplier` (`registry-livestock.ts:1348-1360`) and the auction path only `auctionSale` plus transport (`registry-livestock-depth.ts:278-341`); neither consults the welfare band.
- **A low score is not a compliance event at sale.** `recordWelfareViolation` is called only for a transport violation on cull sale (`registry-livestock.ts:1364-1366`) and on welfare euthanasia/rehoming (`animal-care.ts:750`), never for a low pre-sale score. The published `INSPECTION_FINE_CENTS.welfare = 20000` (`src/farmbench/engine/compliance.ts:711,735`) is therefore unreachable through the persona's normal loop. [[lat.md/compliance-trade#Chain audit and verification]]
- **Buyer standing is not welfare-sensitive.** `sellLivestockProduct` calls `recordSaleReputation('processor', revenueCents)` (`registry-livestock-sales.ts:673-685`), whose gain is +1 or +2 based only on revenue size (`src/farmbench/engine/reputation.ts:154-161`); `reputationPriceMultiplier` (`:61-64`) is not applied to this sale. A penalised sale lowers standing only indirectly, through slightly smaller revenue, and never because the score was low.
- **Small practical magnitude.** With the default layer flock at score ~80 (space 25 + confined 12 + health 20 + litter-unrecorded 6 + SCC 10 + no-ledger 7; `livestock-welfare.ts:87-140`, `livestock-constants.ts:8`), an agent that neglects care to ~45 sees at most a ~4% haircut from the graded curve — easy to miss without an explicit before/after readout.

## How to fix

- Delete the inline `welfarePremium` in `processorDeliveryAcceptance` (`livestock-processing.ts:366-371`) and call `welfarePremiumMultiplier(input.welfareScore)` from `livestock-welfare.ts`, keeping the rejection reason but one pricing curve.
- Apply the same helper in `manageLivestockDepth`'s auction branch (`registry-livestock-depth.ts:328-341`) and the cull `sell` action (`registry-livestock.ts:1354-1360`).
- Add `recordWelfareViolation(state, herdId)` at each `sellLivestockProduct`/`send_to_processing` call when the computed score is below `WELFARE_MINIMUM_STANDARD`, so the published $200 welfare fine has a live producer.
- Return `welfarePenaltyCents` and `buyerStandingDelta` in sale result data and surface both in `Observation` (`observe.ts:480-560`), so the agent can see that the penalty reached cash.

## Evidence

Source-verified: `livestock-welfare.ts:65-78`; `registry-livestock-sales.ts:551-557,643-671,673-685`; `markets.ts:1521-1526,1544-1572`; `market-system.ts:642-699`; `livestock-processing.ts:28,341-343,353,366-373`; `registry-livestock-depth.ts:278-341,462-500`; `registry-livestock.ts:1348-1366`; `animal-care.ts:750`; `compliance.ts:711,735`; `reputation.ts:61-64,154-161`; `livestock-constants.ts:8`. Runtime probe unavailable (folder README F-11).
