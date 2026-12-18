# Stage 5 — Sale gate and price authority

**Verdict: Fully functional.** All claims source-verified; runtime behavior not re-probed.

## Evidence matrix

| Gate | Status | Evidence / exact symbol |
|---|---|---|
| Exposed | Pass | `sell_direct` (order 78, `markets`, `M/A/E`, `market-channels.ts:463-471`) and `sell_product` (order 52, `markets`, `M/A/E`, `markets.ts:909-918`), one entry each. |
| Accepts `processed_*` lots | Pass | `sell_direct` resolves `finishedPrice !== undefined` to admit a `direct` channel for a `processed_*` crop (`market-channels.ts:515,544,609`); `sell_product` routes any `finishedGoodPriceCentsPerKg(product) !== undefined` to `sellFinishedGoodLot` (`markets.ts:927-938`). |
| Price authority | Pass | `value-added-processing.ts#finishedGoodPriceCentsPerKg` (`:206-214`) returns `PROCESSING_LINES[kind].salePriceCentsPerKg` (1,500¢/kg for `freezing`). Sole settlement authority: grep of `src/` finds it only in status, `sell_product`, `sell_direct`, and observe views/alerts. |
| Caller prices ignored | Pass | `sell_direct` echoes `FINISHED_GOOD_PRICE_ARGS`, `IGNORED_SALE_PRICE_ARGS`, `grade` in `ignoredArgs` (`:924-932`) and settles via `settledLotPriceCents` + `sellSpotLot(..., priceIsStateDerived=true, authoritativePriceCentsPerUnit=price)` (`:1204-1278`). `sell_product` echoes the same keys (`:942-947`) and calls `sellFinishedGoodLot` at the register price (`markets.ts:169,204-207,251-267`). `sellSpotLot` never settles a caller price: `settlementPriceCents = ... !priceIsStateDerived ? authoritativePriceCents : priceCentsPerUnit` (`engine/markets.ts:1036-1039`). |
| Sale gate | Pass | `finishedGoodSaleGate` (`value-added-processing.ts:625-666`) blocks spoiled/expired, traceability-incomplete and withdrawal-active lots; `sell_direct` calls it at `:876-894`, `sell_product`/`sellFinishedGoodLot` at `markets.ts:183-186,239-250`; other outlets (`markets-specialty.ts:962-963`, `:1708`, `quotes.ts:629`) call it too. |
| Book value does not cap price | Pass | `engine/market-sale-paths.ts#settledLotPriceCents` sets `bookValueIsCostBasisOnly` true for `processed_*` crops (`:556-559`) and pays `gradeAdjustedMarketPriceCents` (`:694-695`). `frozen` grade discount is 0 (`engine/grade-discounts.ts:35`), so 1,500¢/kg is realised before standing/delivery adjustments. |
| Lien gate keyed to resolved lot | Pass | `sell_direct` uses `lienSaleStatusForLot(state, lot.id)` (`:818`); `sell_product`/`sellFinishedGoodLot` uses `lienSaleGuard(..., lot.id)` (`markets.ts:208`). |
| Settled once | Pass | `sellSpotLot` consumes inventory and posts `cash`/`crop_sales` via one ledger path (`engine/markets.ts:1053-1075`); buyer sale recorded once. |
| Repeatable | Pass | Counter `marketSalePaths.directSales` is day-scoped; capacity `channel.daily_capacity_units` enforced per day. |

## Complete trace

- **Public tool/action and schema**: `sell_direct` args `channel`/`buyer`/`buyerId`, `crop`/`cropId`, `quantity`/`qty`, optional `lotId`/`lot_id`; `sell_product` args `product`/`productId`/`crop`, `quantity`/`qty`.
- **Registration/availability**: `sell_product` is hidden by `LIVESTOCK_ONLY_TOOLS` unless `hasDomain(state,'livestock')` **or** `hasValueAddedInventory` (`registry.ts:1041-1078`); with a freezing line/batch present it is provider-visible. `sell_direct` is always `markets`/`M/A/E`.
- **Handler**: `market-channels.ts#sell_direct:472-…`, `markets.ts#sell_product:918-961` → `sellFinishedGoodLot:155-…`.
- **Engine mutation**: `engine/markets.ts#sellSpotLot` consumes lot quantity, credits cash, debits inventory, posts crop-sale revenue; `recordBuyerSale` updates standing.
- **Scheduler/Night caller**: none (synchronous tool settlement); delivery standing is derived at sale from persisted markers.
- **Persisted state/invariants**: inventory, ledger, `finance.cashCents`, `marketSalePaths` counters/standing; invoice/lien markers in `programsState.applications`.
- **Observation/alert**: `get_value_added_status` publishes `salePriceCentsPerKg` and `expectedRevenueCents`; pending-expiry alerts name `sell_direct`.
- **Ledger/NAV settlement**: cash up, inventory down by lot value, balanced ledger — no double posting.
- **Evidence class**: source-verified.

**Resolved since prior audit** (CF2): the lien gate keys the resolved lot id, not the descriptive product id (`market-channels.ts:815-825`). No open finding at this stage (the `sell_product` lot-selector gap is tracked as F-04 in Stage 8; price/gate authority itself passes).
