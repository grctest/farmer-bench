# Stage 10 — Sale economics by quality grade

**Verdict: Partially functional** (no reachable winter-wheat lot in the 365-day scored horizon). Evidence class: `source-verified`.

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Spot reference 600¢/bu | `winter_wheat.json#base_price:64-68` (600¢/bu, spot_reference) | source-verified |
| Channels: `spot_elevator`, co-op contract, `direct_csa`, `food_hub` | `catalog/data/markets/markets.json` (winter_wheat listed in several market rows); `engine/programs.ts:132` (`marketId === 'wheat' → winter_wheat`); `engine/markets.ts#marketCrop:770-774` | source-verified |
| Grades sensitive to test weight, protein, sprout, DON | `engine/market-sale-paths.ts#settledLotPriceCents:476-549`; `engine/grade-discounts.ts#GRADE_DISCOUNTS`; `engine/crop-completion-harvest.ts:1333-1347` sprout; storage `mycotoxinRiskIndex` | source-verified |
| `specialtyCropEconomicsBand` for wheat | `engine/crop-quality.ts:1846` (`winter_wheat: {yieldSpread: 0.14, costSpread: 0.09}`) — central-80 estimate, advisory | source-verified |
| `settledLotPriceCents` / `buildSettlementTicket` / contract / freight / shrink / dockage / liens / collections applied by every outlet | `engine/market-sale-paths.ts#settledLotPriceCents`, `#lotQualityPricingInputs`, `#saleRefusalFor`, `#CROP_QUALITY_REFUSED_CODE`; `engine/elevator.ts#buildSettlementTicket:922`; `engine/lender.ts#lienSaleGuard`; `engine/marketing-contracts.ts#settleDueCollections`; `tools/registry/logistics.ts`, `tools/registry/markets-tool-sell-spot.ts` | source-verified |
| Buyer cannot use caller-supplied price | `settledLotPriceCents` engine-authoritative; `tools/registry/logistics.ts#settle_elevator` echoes `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` in `ignoredArgs` (`lat.md/tool-catalog.md:82`) | source-verified |
| `sell_spot` with `scheduleHaul:true` and `sell_product` redirect agree | `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; `tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` (bushel lots → `sell_spot`/`settle_elevator`) | source-verified |
| Sprout/lower grade earns less cash | grade table `GRADE_DISCOUNTS`; sprout `sprout_damaged`/`US No. 3` grades from stage 9; `settledLotPriceCents` | source-verified |
| Straw sale settled from persisted truth, no double count | `engine/market-sale-paths.ts#strawIncomeOnceKey/#strawIncomeAlreadyPosted`; `engine/crop-haul.ts` provenance | source-verified |
| No graded lot sold twice | order-id/lot-id idempotency across all outlets (`lat.md/marketing-channels.md`) | source-verified |

## Complete trace

- **Public tool / action + schema:** `sell_spot` (markets, supports `scheduleHaul`, `signalRef`), `settle_elevator` / `haul_load` / `schedule_delivery` (logistics), `sell_product` (redirect for crop products), `sign_marketing_contract` / `settle_contract` (specialty/forward), `sell_direct` / `direct_csa`/`food_hub` via direct channels, `get_elevator_matrix`, `get_inventory`, `get_observation`.
- **Registration / availability:** `tools/registry/markets.ts#marketsToolEntries`, `tools/registry/markets-specialty.ts#specialtyMarketToolEntries`, `tools/registry/market-channels.ts#marketChannelsToolEntries`, `tools/registry/logistics.ts#logisticsToolEntries`, `tools/registry/storage.ts`.
- **Handler:** each outlet resolves `lotQualityPricingInputs(lot, hasStateSignedBuyer)` then calls `settledLotPriceCents`; refusals surface `CROP_QUALITY_REFUSED_CODE`; lien check via `lienSaleGuard`.
- **Engine mutation:** inventory lot consumed, `cash`/`accounts_receivable` posted, buyer standing/reputation deltas, elevator tickets, collections and buyer-default haircuts at Night.
- **Scheduler / Night caller:** `engine/market-system.ts#createMarketSystem` (nightly co-stored risk stamping, due collections/deliveries, spoilage), `engine/marketing-contracts.ts#settleDueCollections`.
- **Persisted state / invariants:** inventory lots with persisted quality, buyer standing, contracts, receivables, lien release markers; `engine/state/invariants.ts` money sweep and `assertStateInvariants`.
- **Observation / alert:** `get_observation` marketing slices (`engine/observe-views.ts#buildSalesObservationSlices`) pointing to `sell_spot`/`price_hta`/`sign_marketing_contract`; deadline wall includes signed deliveries; `get_elevator_matrix` ranks buyers.
- **Ledger / NAV settlement:** `postLedgerEntry` debits inventory/cogs and credits cash/receivables once per lot; `scoreFarmRun` includes cash, receivables, inventory, liens; Day-365 boundary settled through `persistence/run-store.ts`.
- **Exact symbols:** as in matrix; all `source-verified`.

## Findings

- No defect in the sale machinery itself: caller-controlled pricing is **resolved**, and every outlet routes through one persisted-truth price authority.
- The channel is unreachable in the scored horizon because no winter-wheat lot can be minted (WW-01). At-harvest DON evidence is missing for winter wheat (WW-04), so a wet unsprayed lot's sale-time DON refusal relies solely on the storage `mycotoxinRiskIndex` path rather than the harvest stamp.
- Straw sale: distinct lot and once-key are live, but likewise unreachable in the horizon.

## Resolved since prior audit

- "Caller-controlled sale pricing" resolved (`settledLotPriceCents`); "sale outlets not enforcing same gates" resolved (`lotQualityPricingInputs` + `saleRefusalFor` shared across outlets).
