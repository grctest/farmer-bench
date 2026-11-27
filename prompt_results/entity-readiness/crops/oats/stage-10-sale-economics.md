# Stage 10 — Sale economics by quality grade

Stage verdict: **Partially functional**. Every outlet uses state-derived settlement and the severe-moisture gate; the feed/food-grade economics band and oats contract fallback are not wired.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| 400¢/bu spot reference | source-verified | `crops/oats.json:64-68`; `markets.ts#sellSpotLot` reads market price | Pass |
| Channels `spot_elevator`, co-op, `direct_csa`, `food_hub` | source-verified | `tools/registry/market-channels.ts:660-665`; `tools/registry/markets.ts`, `markets-specialty.ts`; `lat.md/marketing-channels.md:13-17` | Pass (generic, not oats-specific) |
| `settledLotPriceCents` never trusts caller price | source-verified | `market-sale-paths.ts:108-182` | Pass |
| Feed vs food grade settles differently on TW/moisture/dockage | source-verified | `GRADE_DISCOUNTS` (`market-sale-paths.ts:22-37`); lot grade from `grainTestWeightBand`/`harvestGrade`; sell-spot moisture dockage `markets-tool-sell-spot.ts:342-376` | Partial (no oats-specific food grade) |
| `specialtyCropEconomicsBand` with oats band live | source-verified | `crop-quality.ts:670,675-...` (`oats: yieldSpread 0.16`); zero callers outside definition | **Fail** (OAT-08) |
| Buyer standing / reputation moves price by published bands | source-verified | `settledLotPriceCents` `counterpartyScore` → `reputationPriceMultiplier` (`market-sale-paths.ts:122-135`); `direct-channels.ts#directPremiumPct` | Pass |
| Severe-moisture gate enforced by every outlet | source-verified | `markets-tool-sell-spot.ts:298-326`; `settle_elevator` at `logistics.ts:936-938`; direct channels check spoilage (`lat.md/crop-operations.md:57`) | Partial |
| `sell_spot` with `scheduleHaul:true` agrees with `sell_product` redirect | source-verified | `markets-tool-sell-spot.ts:241-265`; `market-sale-redirect.ts:33,44` (`redirect: ['sell_spot','settle_elevator']`) | Pass |
| Lower grade / wetter lot earns less cash | source-verified | `qualityAdjustedPriceCents` (`market-sale-paths.ts:61-69`); shrink/drying fee (`markets-tool-sell-spot.ts:342-376`); mycotoxin → `sample` (`:381-432`) | Pass |
| Contract fallback factor for oats with no buyer | source-verified | `timing-curves.ts:798-822` `CONTRACT_GATED_CROPS` excludes oats → `contractSettlementMode('oats', …)` always `'contract'` | **Fail** (OAT-09) |
| Straw sale settled from persisted truth, not double-counted | source-verified | `bale_straw` lot consumed pro rata by `sell_bulk_lot` (`tools/registry/manure.ts:93-102`); grain lot separate | Pass |

## Full trace

1. **Public tool / action + exact schema.** `sell_spot` (generated closed schema with `dry_run`; optional `lotId|lot_id`, `crop`, `quantity`, `scheduleHaul`, `destination`) — `tools/registry/markets.ts` + `markets-tool-sell-spot.ts`; `sell_direct`/`sell_product`/`settle_elevator` — `market-channels.ts`, `market-sale-redirect.ts:33-44`, `logistics.ts:936`; `sell_bulk_lot` (`inventoryLotId|lotId`, `qty|quantityKg|quantity`) — `manure.ts:659-666`; `get_grain_storage_risk` / `preSaleStorageRiskView` — `observability.ts:171`.
2. **Registration / availability predicate.** `marketsToolEntries` (`tools/registry.ts:149`), `marketChannelsToolEntries` (`:152`), `specialtyMarketToolEntries` (`:151`), `logisticsToolEntries` (`:147`), `manureToolEntries` (`:145`); `LIVESTOCK_ONLY_TOOLS` includes `sell_product` so it is hidden without a livestock domain (`registry.ts:485-516`) — crop sellers use `sell_spot`/`settle_elevator`.
3. **Handler.** `sellSpot` path validates lot id, severe moisture, drying/shrink, mycotoxin, standing, certification, delivery queue and then calls `sellSpotLot` (`markets-tool-sell-spot.ts:280-497`); `sellBulkLot` uses catalog price and lien guard (`manure.ts:45-125`).
4. **Engine mutation.** `sellSpotLot` removes quantity from the specific lot and posts cash/crop-sales (`markets.ts#sellSpotLot`, design `lat.md/events-markets.md:11`); `recordBuyerSale` updates standing (`markets-tool-sell-spot.ts:498+`); inventory lot quantity and value reduced pro rata.
5. **Scheduler / Night caller.** Night market system advances prices, wet-holding clocks and shrink (`market-system.ts:231-405`); `settleDueForwardContracts` runs each tick (`:253`); `settleDueCollections`/buyer default in `marketing-contracts.ts` (design `lat.md/marketing-channels.md:23`).
6. **Persisted state + invariants.** `InventoryLotState.quantity/valueCents/grade/moisturePct`; `finance.cashCents` equals ledger cash (`state/invariants.ts:699`); lien guard `lienSaleGuard` before bulk sale (`manure.ts:50-60`).
7. **Observation / alert.** `preSaleStorageRiskView` publishes `mycotoxinRiskIndex`, `siloHeatingRisk`, `sampleGradeSuspected` (`tools/registry/observability.ts:171`); seller sees `cashBidCents`/`rankHaulDestinations` (`lat.md/marketing-channels.md:37-41`).
8. **Ledger / NAV settlement.** `postLedgerEntry` cash debit + crop-sales/other-income credit; lot removed from inventory NAV and cash added; `scoreFarmRun` reads cash and inventory (`scoring.ts:452-459,509`).
9. **Exact source symbols.** `market-sale-paths.ts:22` `GRADE_DISCOUNTS`, `:61` `qualityAdjustedPriceCents`, `:108` `settledLotPriceCents`; `markets-tool-sell-spot.ts:298` severe gate, `:381` mycotoxin, `:397` settled pricing; `market-sale-redirect.ts:44`; `crop-quality.ts:675` `specialtyCropEconomicsBand`; `timing-curves.ts:813` `contractSettlementMode`; `manure.ts:33` `sellBulkLot`.
10. **Evidence class.** `source-verified`; reference 400¢/bu is catalog data (`committed-artifact` for the published baseline, not runtime).

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Sale tools registered once with dry-run schemas where applicable. |
| Reachable | Pass | Lot/destination/lien gates with enabling codes. |
| Executed | Pass | Real ledger postings and lot decrements. |
| Effective | Partial | Grade discounts live; oats feed/food band and fallback dead (OAT-08/09). |
| Observable + recoverable | Pass | Storage risk and redirect codes. |
| Settled + durable | Pass | Cash/ledger invariant source-verified. |
| Repeatable + economical | Pass | Multiple outlets; no runtime profitability claim. |

**Findings:** OAT-08, OAT-09, OAT-10.
