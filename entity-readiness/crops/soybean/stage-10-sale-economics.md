# Stage 10 — Sale economics by quality grade

Canonical settled pricing caps payable cash at the graded market quote across outlets; buyer standing, shrink, dockage and IP identity gates are enforced. A lower grade or wet lot earns less.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| 1,150¢/bu spot reference | committed-artifact | PASS | `soybean.json:64-68` |
| `settledLotPriceCents` caps payable at min(book, graded quote), no caller price | source-verified | PASS | `market-sale-paths.ts:108-182`; caller prices ignored `markets-tool-sell-spot.ts:130` |
| Every outlet uses graded settlement | source-verified | PASS | `sellSpotLot` (`markets.ts:623,654`); consumers in `markets`, `market-channels`, `markets-specialty`, `logistics`, `marketing-contracts`, `lease-engine`, `community`, `advanced-systems`, `perennial-blocks` |
| `specialtyCropEconomicsBand`, `buildSettlementTicket`, contract/IP settlement, freight/shrink/liens | source-verified | PASS | `crop-quality.ts:675-717`; `elevator.ts:755`; `specialty-contracts.ts#identityPreservedSettlementCents:318-337`; `marketing-channels.md` |
| `sell_spot scheduleHaul:true` ↔ `sell_product` redirect agree | source-verified | PASS | `markets-tool-sell-spot.ts:224-241`; `tool-catalog.md:29` (`redirect: ['sell_spot','settle_elevator']`) |
| Buyer standing/reputation moves price by published bands | source-verified | PASS | `settledLotPriceCents` `counterpartyScore` → `reputationPriceMultiplier` (`market-sale-paths.ts:122-136`) |
| Specialty lot meets identity thresholds before premium | source-verified | PASS | `specialtyIdentityGates` (`specialty-contracts.ts:760-815`), consumers `markets-specialty.ts:626,981`, `market-system.ts:1022`; `record_isolation` writer `markets-specialty.ts:649-688` |
| Lower grade / cracked / wetter lot earns less cash | source-verified | PASS | `GRADE_DISCOUNTS` (`market-sale-paths.ts:22-37`), shrink (`sell_spot` scale ticket), mycotoxin→sample (`markets-tool-sell-spot.ts:381-393`) |

## Full trace

- **Public tool/action + exact schema.** `sell_spot` (markets, dry_run-capable) accepts `lotId`, `crop`, `quantity`, `scheduleHaul|schedule_haul`, `destination`, `enforceDelivery`; caller price keys are reported ignored (`markets-tool-sell-spot.ts:130`). `sell_product` redirects crop products (`tool-catalog.md:29`); `marketChannelsToolEntries`, `specialtyMarketToolEntries` expose IP/contract sale actions. Generated closed schemas with dry_run (`registry.ts:198-215,242-256`).
- **Registration/availability predicate.** Single registration per name (`registry.ts:432-441`); `LIVESTOCK_ONLY_TOOLS` excludes `sell_product` for crop-only farms (`registry.ts:485-516`); phase gating.
- **Handler.** `sellSpot` handler resolves destination standing/delivery, `mycotoxinRiskIndex` → effective grade, `settledLotPriceCents` → `effectivePrice`, then `sellSpotLot` (by `lot.id`) to post cash (`markets-tool-sell-spot.ts:397-497`).
- **Engine mutation.** `sellSpotLot` decrements the exact graded lot, posts cash/crop-sales ledger, records buyer sale and reputation (`markets.ts:654-`).
- **Scheduler/Night caller.** `settleDueCollections` and delivery-window misses run in market/Night passes (`market-system.ts#applyDeliveryWindowMisses`, `marketing-channels.md:23`); liens/collections at sale.
- **Persisted state + invariants.** Lot quantity integer, `finance.cashCents` equals ledger cash; `assertStateInvariants` cross-checks (`invariants.ts:11`).
- **Observation/alert.** `get_profit_levers`/opportunities disclose selling levers (`tools.md:24`); specific rejection codes (`DELIVERY_DEFERRED`, `SEVERE_MOISTURE`, enabling tools).
- **Ledger/NAV settlement.** Cash/crop-sales/receivables posted once; deferred receivables discounted in scoring (`scoring.md:11`).
- **Exact source symbols.** `market-sale-paths.ts#settledLotPriceCents#GRADE_DISCOUNTS#qualityAdjustedPriceCents`, `markets.ts#sellSpotLot#sellSpot`, `elevator.ts#buildSettlementTicket#elevatorSettlementCents`, `specialty-contracts.ts#identityPreservedSettlementCents#specialtyIdentityGates`, `tools/registry/markets-tool-sell-spot.ts:381-497`, `tools/registry/markets-specialty.ts:626,981,1108`.
- **Evidence class.** Source-verified; price reference committed-artifact; runtime not re-probed.

## Stage verdict

**Fully functional** for settlement trust; no caller-price mint found in source.
