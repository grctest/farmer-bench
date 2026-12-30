# Sale

## Run context

Seed: not executed (intended `--seed 1`). Ruleset: `standard`. Opening: `standard` canonical. Horizon:
365 days. Runtime probe: not performed.

## Scope

`sell_spot` and any registered direct/specialty path that supports the lot; verify evening phase,
delivery requirements, grade/storage-adjusted price, root quantity/value consumption, freight,
lien/withdrawal gates, and cash posting. Do not use `sell_product` for crop lots.

## Evidence matrix

| Stage check | Public tool / action | Exact schema | Registration & availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Spot sale | `sell_spot` / `sell_spot` | Declared schema: `crop`/`crop_id`, `lotId`/`lot_id`, `quantity`/`qty`, `signalRef`; caller price/dest keys are rejected (`CALLER_PRICING_IGNORED`) or echoed in `ignoredArgs` | `sellSpotToolEntries` order 22, domain `markets`, phase `E` only | `market-sale-paths` quote → `gradeDiscount` / `settledLotPriceCents`; gates: bushel-only (flowers), buyer standing, lien, delivery, lot hold, settlement guard; then `sellSpotLot` | `sellSpotLot` consumes `lot.quantity`, credits `crop_sales`, debits `cash`; `recordBuyerSale`; friction `marketing`/`cash`; queue idle cost; standing penalty | `sellSpotLot` → `consumeInventoryQuantity` (handles `storageStructureId` references) | Inventory lot quantity/value + ledger; invariants check safe integer quantities; grade from `spotGrade` | Returns `priceCentsPerUnit`, `effectivePriceCentsPerUnit`, `grade`, `paidQuantity`, `netRevenueCents`, `dryingFeeStatus` | `cash` debit + `crop_sales` credit; `marketing`/`cash` friction; NAV inventory removed; `recordBuyerSale` | `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; `engine/markets.ts#sellSpotLot` | source-verified |
| Spot quote / grading | `sell_spot` via `spotQuoteForLot` | — | Same tool, read helper | `spotQuoteForLot` reads `marketPrice` + `effectiveGradeForLot` + `settledLotPriceCents`; root lots never enter `elevatorLot` drying/shrink branch | None (quote) | — | Reads lot `valueCents`, `storageQuality`, grade, unit | `marketPriceCentsPerUnit`, `gradeAdjustedMarketPriceCents`, `source: lot-value\|market-grade` | — | `engine/markets.ts#spotQuoteForLot`; `engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Direct / specialty channel | `sell_direct` / `sell_direct` | Declared schema: `channel`/`buyer`/`buyerId`, `crop`/`cropId`, `quantity`/`qty`, `lotId`/`lot_id`, `grade` (ignored) | `marketChannelsToolEntries` order 78, domain `markets`, phase `M/A/E`; `channel` must be `direct`/`contract` and include crop | Finds eligible lot (unit/grade), checks `food_hub` `local_csa` certification, buyer standing/contract review, lien, `lotConsumptionBlock`, `lotSettlementGuard`; `directSaleEffectiveGrade`; `settledLotPriceCents`; `sellSpotLot` | Same inventory/ledger mutation as spot; charges direct labour `labourCents`; channel counter + standing; `recordBuyerSale` | Same | `extendedSystems.marketSalePaths.directSales` day counter; ledger | Returns `channel`, `priceCentsPerUnit`, `grade`, `labourCents`, `revenueCents`, `saleUnit` (root unit label bug F24-10) | `cash` debit + `crop_sales` credit; `labor` debit + `cash` credit; NAV inventory removed | `tools/registry/market-channels.ts#sell_direct`; `engine/direct-channels.ts#channelSaleUnit` | source-verified |
| Potato outlet refusal matrix | `settle_specialty_contract` | `outlet`/`buyer`, `lotId`, `contractId` | `specialtyMarketToolEntries` order 33, domain `markets`, phase `M/A/E` | `potatoOutletGradeDecision` refuses `sample` at `processor`; food_hub/direct_csa discount/accept; only applied on this contract path, not `sell_spot`/`sell_direct` | Lot settlement via `settledLotPriceCents` | — | Lot consumed | `UNACCEPTED_GRADE` / settlement | `cash` debit + `sales` credit | `tools/registry/markets-specialty.ts#settle_specialty_contract`; `engine/crop-quality.ts#potatoOutletGradeDecision` | source-verified |
| Root quantity/value consumption | `sell_spot` / `sell_direct` | — | `sellSpotLot` | `assertSaleAmounts` requires integer quantity for `cwt`/`t`; `sellSpotLot` checks `lot.quantity >= quantity` and reserved haul/crop-share | `consumeInventoryQuantity(farm.inventory, lotId, quantity)` removes/partially shrinks the lot | — | `InventoryLotState` quantities safe integer; invariant `assertStateInvariants` | `paidQuantity`, `scaleShrinkQuantity` (0 for roots) | gross = `paidQuantity × effectivePrice`; no drying fee for roots (`dryingService false`) | `engine/markets.ts#sellSpotLot`; `engine/storage-logistics.ts#consumeInventoryQuantity` | source-verified |
| Price authority | `sell_spot` / `sell_direct` | — | `IGNORED_SALE_PRICE_ARGS` | Caller `priceCents`/`price` is refused (`CALLER_PRICING_IGNORED`) or `priceCentsPerBu` ignored; `sellSpotLot` re-derives quote unless `priceIsStateDerived` | None on refusal | — | No state change | `ignoredArgs` | None | `tools/registry/markets-tool-sell-spot.ts#attemptedSpotPriceArgs`; `engine/markets.ts#sellSpotLot` | source-verified |
| Potato contract gate | `sell_spot` / `sell_direct` | — | `CONTRACT_SALE_STRICT_CROPS` includes `potato` | `settledLotPriceCents` calls `contractSaleMode(cropId, hasOpenBuyerContract)` → `no_contract` → returns `NO_CONTRACT` refusal (zero payable) | None on refusal | — | No state change | Refusal `enablingTool: 'sign_forward_contract'` (unregistered — F24-04) | Zero payable | `engine/market-sale-paths.ts#settledLotPriceCents`, `#noContractRefusal`; `engine/timing-curves.ts#contractSaleMode` | source-verified |
| Storage-adjusted price | `sell_spot` / `sell_direct` | — | `rootStorageSettlementDock` | `settledLotPriceCents` applies `storageDock = max(lossShare, conditionDock + rotShare)` to the grade-adjusted market price | — | — | `storageQuality.storageLossPct` already reduced quantity/value | `priceCentsPerUnit` | **Double-count of storageLossPct (F24-02)**; sugar `valueFactor>1` capped (F24-05) | `engine/market-sale-paths.ts#rootStorageSettlementDock`, `#settledLotPriceCents` | source-verified |
| Freight / delivery | `sell_spot` | `enforceDelivery`, `scheduleHaul`, `truckId`, `destination` | `hasDeliveryInfrastructure(state)` gates `enforceDelivery` | `standard` has no `elevator`, so `enforceDelivery = false`; if enabled, ranks destinations, requires `haul_load`/`DELIVERY_REQUIRED`, queue cost/standing penalty | No haul mutation here (booking only) | — | `state.elevator` absent in standard | `deliveryEnforcementEnabled: false` in response | Queue idle cost `marketing`/`cash`; standing penalty | `tools/registry/markets-tool-sell-spot.ts#hasDeliveryInfrastructure`; `engine/market-system.ts#deliveryEnforcementEnabled` | source-verified |
| `sell_product` misuse | `sell_product` | — | `LIVESTOCK_ONLY_TOOLS`; crops-only opening hides it (`availableToolsForState`) | If called, `cropSaleRedirectFor` redirects root lots to `sell_spot`/`sell_direct` | None | — | — | Redirect/validation error | None | `tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`; `tools/registry.ts#availableToolsForState` | source-verified |

## Trace

1. **Evening-only spot.** `sell_spot` is registered with `phase: 'E'`; calling it in morning/afternoon
   is rejected `PHASE_NOT_ALLOWED` by the dispatcher. `sell_direct` is `M/A/E`.
2. **Crop/lot gates.** `sell_spot` blocks ornamental/flower lots via `bushelOnlyLotBlock` (not root),
   resolves an explicit `lotId` (and refuses `UNKNOWN_LOT` instead of falling back), checks buyer
   standing (elevator), lien (`lienSaleGuard`), lot hold (`lotConsumptionBlock`), and the shared
   `lotSettlementGuard`. `sell_direct` additionally enforces channel crop membership and
   `requires_certification` (`local_csa` for `food_hub`) and the day-scoped capacity counter.
3. **Price.** `sell_spot` computes `rawQuote = marketPrice(...)` (per cwt/t for roots), converts the
   catalog unit price by the standing ratio, then calls `settledLotPriceCents` with the lot's
   persisted grade, `lotQualityPricingInputs` and `rootStorageSettlementDock`. Root lots are not
   `elevatorLot`, so `dryingFeeCents = 0` and no scale shrink is applied. The caller cannot supply a
   price; a price key is rejected with `CALLER_PRICING_IGNORED`.
4. **Contract gate.** All sale paths pass `hasOpenBuyerContract(state.market?.contracts, cropId)`.
   `contractSaleMode('potato', false)` is `no_contract` because `CONTRACT_SALE_STRICT_CROPS` contains
   potato; the path returns `NO_CONTRACT` with zero payable. This contradicts `get_crop_guide`'s
   `withoutContractFactor: 0.8` and the harvest `contractSettlementMode` (F24-03).
5. **Grade/quality adjustment.** `settledLotPriceCents` caps the grade on DON/bruise/moisture,
   applies `qualityAdjustedPriceCents` (root ladder: US No. 1 0%, US No. 2 2%, US No. 3 5%, sample
   15%), then `applyStorageCap` (`min(price, gradeAdjusted × (1 − storageDock))`). Because
   `advanceStoredCropQuality` already reduced both `quantity` and `valueCents` by the same `keep`, the
   settlement `storageDock` charges the cumulative `storageLossPct` a second time (F24-02). For sugar
   beet, `valueFactor > 1` is only honoured when the lot carries `settledValueFactor` +
   `stateDerivedValueFactor`: no producer stamps `settledValueFactor`, so the premium is capped to the
   quote (F24-05).
6. **Settlement.** `sellSpotLot` consumes the lot quantity, posts `cash` debit and `crop_sales` credit
   for the gross revenue, and `dryingFeeCents` (0 for roots). The tool then posts
   `spotSaleFrictionCents` as `marketing`/`cash` and any elevator queue idle cost. `recordBuyerSale`
   updates counterparty standing. Cash and inventory are recomputed from the ledger/quantity.
7. **`sell_product`.** It is hidden for a crops-only farm (`availableToolsForState` checks
   `LIVESTOCK_ONLY_TOOLS` and domain/inventory) and, if called with a crop, `cropSaleRedirectFor`
   points at `sell_spot`/`sell_direct`. No crop lot can settle through `sell_product`.
8. **Observation / alerts.** `get_inventory` returns root storability, grade, clamp and holding
   conditions; `get_observation` returns `rootLotQuality` + `CLAMP_HOLD_EXCEEDED`/`ROOT_HOLDING_WINDOW`
   alerts. `get_market_prices`/`get_market_standing` inform the agent.

## Stage verdict

**Exposed / reachable / executed (source-verified); not fully effective.** The sale handler is
authoritative on price and quantity and handles root units correctly, but the value delivered is wrong
for stored root lots (F24-02), high-sugar sugar beet loses its premium (F24-05), potato without a
contract is refused while the guide promises a fallback (F24-03/F24-04), and the direct-channel
response mislabels the root sale unit (F24-10). Runtime not re-probed.
