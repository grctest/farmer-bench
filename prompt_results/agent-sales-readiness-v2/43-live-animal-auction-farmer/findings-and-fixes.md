# Findings and fixes - 43 live animal auction farmer

Verdict: **partial**. A successful auction really settles commission, shrink, yardage and transport into cash, and the bid ladder is seeded. But a reserve failure records no loss, and the reserve and fees are invisible and caller-uncontrollable. Severities: **2 high, 6 medium, 4 low**. Source-only audit: runtime not re-probed.

## High

### H1 - A reserve-failed auction records no loss
- Evidence: `auctionSale` returns `RESERVE_NOT_MET` with zero settlement (`src/farmbench/engine/livestock-processing.ts:729-741`); the handler returns `AUCTION_UNSOLD` with unchanged state and no ledger/notice/movement (`src/farmbench/tools/livestock/registry-livestock-depth.ts:431-435`).
- Fix: post an unsold cost (yardage + transport) to `losses`/`cash`, record a movement/notice and return `lossCents`.

### H2 - The reserve is engine-set, private and invisible to the agent
- Evidence: `AUCTION_RESERVE_FRACTION = 0.85` is a non-exported local (`registry-livestock-depth.ts:89`) consumed at `:420-422`; a caller `reserveCentsPerHead` is echoed as ignored (`:371-380`); no read returns the reserve.
- Fix: export/publish the reserve and add a bounded reserve argument (or state explicitly that it is engine-set), and expose it in `get_auction_quote`.

## Medium

### M1 - `AUCTION_UNSOLD` names no recovery tool
- Evidence: `registry-livestock-depth.ts:431-435` returns only the `AuctionResult`.
- Fix: add `enablingTool` and reserve/bid figures.

### M2 - The auction action is missing from the tool description
- Evidence: `manage_livestock`'s action list omits `auction` (`src/farmbench/tools/livestock/livestock.ts:99-105`), though the handler supports it (`registry-livestock.ts:416-419`).
- Fix: document the action (and `processor_delivery`/`processor_queue`).

### M3 - The pre-listing quote uses a different price basis
- Evidence: `get_auction_quote` prices from `defaultCullPriceCentsPerHead` (`src/farmbench/tools/registry/quotes.ts:585-597`), while the sale uses `auctionBookValueCentsPerHead` × welfare × grade × genetics (`registry-livestock-depth.ts:395-422`).
- Fix: share the base computation.

### M4 - No buyer-standing effect on an auction sale
- Evidence: the movement carries `counterpartyId` (`registry-livestock-depth.ts:445`) but no `recordBuyerSale`/reputation write follows (`:437-480`).
- Fix: record the sale in the counterparty authority.

### M5 - Transport discounts proceeds without a freight cost; shrink is a private literal
- Evidence: `transport.payoutMultiplier` scales net proceeds (`registry-livestock-depth.ts:429`; `livestock-processing.ts:595-643`); `AUCTION_SHRINK_PCT = 2.5` is private (`registry-livestock-depth.ts:88`).
- Fix: model freight as a cost and derive/publish shrink.

### M6 - A zero-net sale still removes the animal
- Evidence: the ledger posts `result.netCents` with no minimum-proceeds guard (`registry-livestock-depth.ts:461-480`).
- Fix: refuse non-positive net proceeds unless explicitly accepted.

## Low

### L1 - Duplicate commission default
- Evidence: `auctionSale` defaults to literal `200` (`livestock-processing.ts:687`) instead of `AUCTION_BASE_COMMISSION_BPS` (`:47`).
- Fix: use the constant.

### L2 - The documented bid helper is not the sale's generator
- Evidence: `auctionBidsFromPrice` is used by the quote read (`quotes.ts:592`); the sale uses `auctionBidsForState` (`registry-livestock-depth.ts:414`).
- Fix: document the sale authority.

### L3 - Bids come from three fixed bidders
- Evidence: `auctionBidsAtSpread` defaults to `buyer-a/b/c` (`livestock-processing.ts:1134-1158`).
- Fix: derive bidders from buyer demand or standing.

### L4 - The receipt has no ledger entry id
- Evidence: the payload (`registry-livestock-depth.ts:482-510`) reports the settlement but not the posting id.
- Fix: return the ledger entry id.
