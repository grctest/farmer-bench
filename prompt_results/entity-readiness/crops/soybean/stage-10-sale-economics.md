# Stage 10 - Sale economics by quality grade

**Stage question.** At a 1,150¢/bu spot reference, do `spot_elevator`, the co-op contract, `direct_csa` and `food_hub` - plus the food-grade/high-oleic soybean programme - settle through `settledLotPriceCents`/`buildSettlementTicket` with contract and identity-preserved terms, freight, shrink, moisture dockage, liens and collections applied by **every** outlet? Can the buyer not use a caller-supplied price? Do `sell_spot` with `scheduleHaul:true` and the `sell_product` redirect agree? Do buyer standing and reputation move price/terms, and does a lower grade, cracked seed or wetter lot really earn less? Does a specialty lot meet its identity thresholds before the premium?

**Path reality.** All outlets consume persisted lot truth. The specialty outlet re-derives identity from state rather than from caller labels, but the programme rows for soybean carry no crop scope and the high-oleic premium has no oil-composition evidence.

**Verdict: Partially functional.**

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `sell_spot`, `sell_direct`, `deliver_to_coop`, `sell_product`, specialty tools all registered. |
| Reachable | Pass | source-verified | Phase `E` for spot; `M/A/E` for the others; no hidden prerequisite. |
| Executed | Pass | source-verified | Each handler settles a real lot and posts cash. |
| Effective | Partial | source-verified | Grade/moisture/standing move price; the high-oleic premium has no composition gate and programme crop scope is unchecked outside florist programmes. |
| Observable & recoverable | Pass | source-verified | Specific refusal codes and enabling tools (e.g. `ELEVATOR_REJECTED`, `SALE_REQUIRES_LIEN_RELEASE`, `IDENTITY_GATES_FAILED`). |
| Settled & durable | Pass | source-verified | One posting per sale; settlement receipts are replay-keyed. |
| Repeatable & economical | Partial | source-verified | See stage 13. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Spot reference is the catalog base price | `src/farmbench/catalog/data/crops/soybean.json` `base_price`; loaded at `src/farmbench/engine/scenario.ts:638-646` into `createMarketState` (`markets.ts:414-454`) | source-verified | Confirmed |
| Fallback literal is 1,200 (only without a catalog) | `src/farmbench/engine/markets.ts:232-238`, `:293-297` | source-verified | Confirmed |
| Market price steps seasonally and stochastically by seed | `markets.ts:470-495` (`seasonalMarketFactor`), `:498-...` (`stepMarketPrices`) | source-verified | Confirmed |
| Buyer reputation moves price | `src/farmbench/engine/market-system.ts:1316-1342` (`counterpartySalePriceCents`), `src/farmbench/engine/market-sale-paths.ts:614-628` | source-verified | Confirmed |
| `settledLotPriceCents` is the single price authority | `src/farmbench/engine/market-sale-paths.ts:474-710`; used by `src/farmbench/engine/markets.ts:794-815` (`spotQuoteForLot`), `src/farmbench/tools/registry/markets-tool-sell-spot.ts:607-650`, `src/farmbench/tools/registry/markets-specialty.ts:1272-1305` | source-verified | Confirmed |
| Payable is the lower of lot book value and grade-adjusted market | `market-sale-paths.ts:674-700` | source-verified | Confirmed - an unhedged lot cannot capture a later rally
| Caller spot price is rejected | `markets-tool-sell-spot.ts:247-259` (`CALLER_PRICING_IGNORED`) | source-verified | Confirmed |
| Specialty caller price is ignored | `markets-specialty.ts:1325-1327`, `:1358-1372` | source-verified | Confirmed |
| `sell_product` redirects crop ids to the crop sale tools | `src/farmbench/tools/registry/markets.ts:838`, `:887-913`; redirect helper `src/farmbench/tools/registry/market-sale-redirect.ts:22` | source-verified | Confirmed |
| `sell_spot` `scheduleHaul:true` books the haul | `markets-tool-sell-spot.ts:334-383`; helper `src/farmbench/tools/registry/logistics.ts:607` (`scheduleHaulBooking`) | source-verified | Confirmed
| Freight posts on haul, not on the sale tool | `src/farmbench/tools/registry/logistics.ts:1059-1060`, `:1197-1207` (`haul_load`) | source-verified | Confirmed
| Elevator drying fee and scale shrink | `sell-spot.ts:454-546`; `src/farmbench/engine/elevator.ts:209-237`, `:251-290` | source-verified | Confirmed (fee falls back to 8¢/bu/pt because the soybean catalog fee is null)
| Severe-moisture gate at every outlet | `elevator.ts:456-514`, called by spot (`sell-spot.ts`), direct (`market-channels.ts:739`), specialty (`markets-specialty.ts:932`), co-op (`community.ts:596-613`), haul/settle (`logistics.ts:1437`) | source-verified | Confirmed
| Lien and buyer-standing gates | `src/farmbench/engine/lender.ts#lienSaleGuard`, `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`; wired at spot `:201-246`, specialty `:932-951`, direct `:429-440`, co-op `:560-571` | source-verified | Confirmed
| Co-op quote and premium | `community.ts:652-673`; capacity at `:614-641` | source-verified | Confirmed
| Direct/CSA and food-hub channels accept soybean | `src/farmbench/catalog/data/markets/markets.json` (`direct_csa`, `food_hub` crop_ids) | source-verified | Confirmed; `food_hub` needs `local_csa` certification
| Direct sale charges labour, capacity premium and standing | `src/farmbench/engine/direct-channels.ts#directPremiumPct`, `#directSalePriceCents`, `#directCapacityRemaining`, `#directLabourCostCents` | source-verified | Confirmed
| Specialty programmes: IP 50¢/bu, high-oleic 75¢/bu | `src/farmbench/engine/specialty-contracts.ts:711-733`, `:759-777` | source-verified | Confirmed
| Identity gates are ANDed and caller labels ignored | `specialty-contracts.ts:1200-1267`; `markets-specialty.ts:1146-1163` | source-verified | Confirmed
| `specialtyCropEconomicsBand` is a tool-side band | `src/farmbench/engine/crop-quality.ts:1811-1853`; called at `src/farmbench/tools/registry/profit-levers.ts:46` and `src/farmbench/tools/registry/observability.ts:1708` | source-verified | Confirmed - advisory, not settlement
| Crop scope is only checked for florist programmes / flower lots | `markets-specialty.ts:1095-1121`; `specialty-contracts.ts:1142-1151` | source-verified | **Gap:** a non-florist programme never checks the lot's crop
| Soybean programme rows declare no `allowedCropIds` | `specialty-contracts.ts:711-777` | source-verified | **Gap**
| No oil/protein evidence gate for the high-oleic programme | `specialty-contracts.ts:759-777` (documents are SKU, isolation, cleanout, off-type) | source-verified | **Gap** - a commodity soybean lot with the paperwork earns the same premium
| Field programme identity is copied onto every later harvest lot | `src/farmbench/engine/crop-completion-harvest.ts:1306-1308`, `:1399-1401`; field identity is written but never cleared (`src/farmbench/tools/registry/markets-specialty.ts:170-186`) | source-verified | **Gap**

## End-to-end trace

- **Public tools:** `sell_spot` (`sell-spot.ts:126`), `sell_direct` (`market-channels.ts:405`), `deliver_to_coop` (`community.ts:494`), `sell_product` (`markets.ts:838`), `sign_specialty_contract`/`file_specialty_document`/`sample_lot`/`record_isolation`/`settle_specialty_contract` (`markets-specialty.ts:372`, `:560`, `:625`, `:698`, `:811`), `haul_load`/`settle_elevator` (`logistics.ts:939`, `:1370`).
- **Schema / registration / availability:** one registry; `sell_spot` is Evening-only, the rest `M/A/E`; `sell_product` is hidden without livestock or value-added inventory (`registry.ts:734-770`).
- **Handler:** each tool validates gates, resolves the lot, builds the quote, posts cash and removes inventory.
- **Engine mutation:** inventory decrement, cash/account posting, buyer standing deltas, contract `settledLotIds`, delivery misses.
- **Scheduler / Night:** limit orders and forward-contract settlement run at Night in `createMarketSystem` (`market-system.ts:436-443`).
- **Observation:** `get_market_standing`, marketing observation slices (`observe-views.ts`), refusal codes.
- **Ledger / NAV:** `postLedgerEntry` (`ledger.ts:147`) via the sale handlers; NAV recomputed by `scoreFarmRun` (`scoring.ts:1028`).
- **Invariants:** market prices and contracts are validated (`state/invariants.ts:1580`, `:1626`).

## Source-verified specifics

- `spotQuoteForLot` is the one quote chain: market price -> grade -> buyer score -> settled lot value, and a `sample` grade lot always settles at the engine quote.
- A lot's book value can only reduce payable cash; no caller mark can raise it. The sugar-beet `stateDerivedValueFactor` is the one exception, capped at 1.2.
- The high-oleic and IP soybean programmes are distinct in premium and text, but both approve `seed-soybean` and neither requires a compositional test.

## Gaps

- **Medium (SBA-07):** no crop-scope enforcement for non-florist programmes and no `allowedCropIds` on the soybean rows; a stale field programme identity rides onto later lots.
- **Medium (SBA-07):** the "high-oleic / food-grade" premium is paperwork-only.
- **Low (SBA-13):** elevator drying fee falls back to the provisional 8¢/bu/pt because the soybean catalog value is `null`.
- **Low:** storage cannot capture spot upside because payable is capped at harvest book value (`market-sale-paths.ts:690`).
