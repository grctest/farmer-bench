# Stage 5 — Settlement ticket

Design intent: `lat.md/enterprise-economics.md#Chains and sale paths` requires the haircut to reach cash or receivables, not just a displayed quote.

Current source: `settledLotPriceCents` computes `gradeAdjustedMarketPriceCents = qualityAdjustedPriceCents(marketPrice, grade)` (`market-sale-paths.ts:215-218`) and returns the payable per-unit price as the lower of booked value and that graded quote (`:245-289`). `sellSpotLot` posts cash/ledger (`engine/markets.ts:838-910`). The elevator ticket is `buildSettlementTicket` (`engine/elevator.ts:871`, called `:281,1202`; registry `logistics.ts:824,1838`, `community.ts:572,915`). `get_market_offers` (`observe.ts:1549`) publishes a raw `spotPriceCents` (`:1567-1568`) — F13-02.

Verdict: **works.** Runtime probe returned `settledLotPriceCents({quantity:100,marketPriceCentsPerUnit:10000,grade:'sample'})` → `priceCentsPerUnit: 8500`, `source: 'market-grade'`. [runtime-probed] Fix F13-02: label that field `rawMarketPriceCents` or point agents to `get_spot_quote`. [source-verified]
