# Stage 10 — Sale economics by quality grade

**Result: partially functional** (R/F gates partial). Gates E/X/O/S/P pass.

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| 450¢/bu is sorghum's own reference; catalog sets market state | `sorghum.json#base_price = 450`; `engine/scenario.ts:643-651` feeds all catalog base prices into `markets.ts#createMarketState`; `marketCrop` maps only corn_early/winter_wheat (`markets.ts:770`) | source-verified |
| Fallback quote is 500¢/bu, not the catalog value | `markets.ts#DEFAULT_PRICE_PROFILES.sorghum.basePriceCents = 500` (corn fallback also 500, catalog corn 460) | source-verified — SG-07 (Low) |
| Settled-truth pricing choke point | `engine/market-sale-paths.ts#settledLotPriceCents` — engine quote authoritative, lot value a cost basis, caller price ignored | source-verified |
| Grade haircuts shared by every outlet | `grade-discounts.ts#GRADE_DISCOUNTS` forwarded as `market-sale-paths.ts#GRADE_DISCOUNTS`, `#qualityAdjustedPriceCents`, `#gradeDiscountFromPriceCents` | source-verified |
| Buyer standing / reputation / freight / shrink / liens | `market-sale-paths.ts#applyCounterpartyTerms` → `reputation.ts#reputationPriceMultiplier`; `elevator.ts#buildSettlementTicket`, `#applyReputationTermsToSettlement`; `lender.ts#lienSaleGuard` | source-verified |
| `sell_spot` with `scheduleHaul:true` and redirect agree | `logistics.ts#canonicalDeliveryDest`, `#scheduleHaulBooking`; `market-sale-redirect.ts#cropSaleRedirectFor` (advisory) | source-verified |
| Severe-moisture gate at all outlets | `elevator.ts#assertLotSaleable` callers in logistics/market-channels/markets-specialty/markets-tool-sell-spot | source-verified |
| Co-op / CSA / food-hub outlets omit sorghum | `catalog/data/markets/markets.json`: `spot_elevator.crop_ids` includes `sorghum`; `coop_contract`, `direct_csa`, `food_hub` do not. `tools/registry/market-channels.ts:540-555` refuses with `VALIDATION_ERROR`; `markets.ts:460-475` contract buyer lookup follows the same lists | **defect SG-01** |
| `ip_sorghum` premium programme has no crop scope | `specialty-contracts.ts#ip_sorghum` (lines 818-842) has no `allowedCropIds`; `#specialtyProgrammeAcceptsCrop` returns true when undefined (`:1139`) and is only invoked for florist programmes at `markets-specialty.ts:1101-1104` | **defect SG-02** |

## Full trace

- **Public tools.** `sell_spot` (markets), `settle_elevator`/`haul_load`/
  `schedule_delivery` (logistics), `sell_direct` (market-channels),
  `sign_marketing_contract` (markets), `sign_specialty_contract`/
  `settle_specialty_contract` (markets-specialty), `crop_sale_redirect`
  (market-sale-redirect), `get_market_channels`, `inspect_lot`.
- **Registration/availability.** All single registry entries; `sell_product` is
  livestock/value-added-only and redirects crop lots with a unit-aware hint.
- **Handlers.** `markets.ts#sellSpotLot`, `markets-tool-sell-spot.ts#sellSpotToolEntries`,
  `logistics.ts#settleElevator`, `market-channels.ts#sellDirect`,
  `markets-specialty.ts#settleSpecialty`, `elevator.ts#buildSettlementTicket`.
- **Engine mutation.** One lot consumed by id; cash/receivables posted once through
  `ledger.ts#postLedgerEntry`; `lot.incomePostedStamp` + `idempotencyKey` prevent
  double sale; `cropShareReservedQuantity`/`haulReservedQuantity` block reserved bushels.
- **Scheduler/Night caller.** `market-system.ts#createMarketSystem` closes prices,
  settles forward contracts, delivery-window misses and Night limit fills using the
  same `settledLotPriceCents`.
- **Persisted state/invariants.** `InventoryLot` consumed/removed, `finance.cashCents`,
  `receivables`, `buyerStanding`, `contract.status`, `assertLedgerBalanced`.
- **Observation/alert.** `observe-views.ts#buildSalesObservationSlices`, `inspect_lot`
  publishes every persisted quality factor with a plain-language reason; deadlines
  list contract due days.
- **Ledger/NAV.** `postLedgerEntry` debits cash / credits `crop_sales`;
  `scoring.ts#collectRawSums` reads `receivables` and remaining inventory.

## Defects

- SG-01 (High): the prompt names `spot_elevator`, a co-op contract, `direct_csa`,
  and `food_hub` as sorghum outlets, but only `spot_elevator` lists the crop. A
  `sell_direct` attempt on a sorghum lot is refused at
  `market-channels.ts:540-555`; the co-op channel and direct channels likewise omit
  it. A forward contract can be signed with `buyer: 'spot_elevator'` (which lists
  sorghum), but the advertised co-op/CSA/food-hub paths are dead.
- SG-02 (Medium): `ip_sorghum` lacks `allowedCropIds`, so
  `specialtyProgrammeAcceptsCrop('ip_sorghum', anything)` returns true. Today the
  helper is only consulted for florist programmes, so a live cross-crop premium
  exploit is not demonstrated; the advertised crop-scope constraint is absent and
  would fail open if the gate were reused by a grain outlet.
- SG-07 (Low): the no-catalog fallback quote for sorghum is 500¢/bu (same as the
  corn fallback) rather than the catalog's 450¢/bu. Live runs use catalog prices, so
  settlement is correct; only fallback/tool-fixture reads can mislead.
