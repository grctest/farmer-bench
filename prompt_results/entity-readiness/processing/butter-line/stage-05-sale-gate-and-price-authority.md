# Stage 5 — Sale gate and price authority (`sell_direct`, `sell_product`)

Verdict: **Partially functional** (F-03, F-07, F-08). All claims **source-verified**.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | `sell_direct` (`market-channels.ts#sell_direct`, order 78, `markets`, `M/A/E`, `:463-...`) and `sell_product` (`markets.ts#sell_product`, order 52, `markets`, `M/A/E`, `:909-961`) are single registered entries; `sell_product` is also exposed to value-added farms without livestock via `availableToolsForState` (`tools/registry.ts:1058-1078`) | source-verified |
| Price authority | Pass | `finishedGoodPriceCentsPerKg` maps `processed_butter` → `PROCESSING_LINES.butter.salePriceCentsPerKg = 9_500` (`value-added-processing.ts:206-214`, `:81`); both handlers derive price from that function (`market-channels.ts:515`, `:1152`; `markets.ts:169`) | source-verified |
| Caller-proof | Pass | `FINISHED_GOOD_PRICE_ARGS` price keys are echoed in `ignoredArgs` / filtered from the provider schema (`markets.ts:139-147`, `market-channels.ts:922-932`, `input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS`); `sellSpotLot` uses the engine quote when `priceIsStateDerived` is false (`markets.ts:1032-1039`) | source-verified |
| Lot acceptance | Pass | `sell_product` routes `processed_*` products through `sellFinishedGoodLot` (`markets.ts:927-933`); `sell_direct` accepts a finished price on a direct channel even when `crop_ids` omits the product (`market-channels.ts:539-545`) | source-verified |
| Gate at every outlet | Partial | `finishedGoodSaleGate` (`value-added-processing.ts:625-666`) is called by `sell_product` (`:185`, `:239`), `sell_direct` (`:877`), specialty (`:963`), community (`community.ts:429`) and market-system limit fills (`:1612`); but the shared `lotConsumptionBlock` residue hold is skipped for finished goods at both live sale outlets — F-07 | source-verified |
| Expired / withdrawal refusal | Pass | Spoiled or date-expired batches return `EXPIRED_PRODUCT`; inherited withdrawal returns `WITHDRAWAL_ACTIVE`; incomplete lineage returns `TRACEABILITY_INCOMPLETE`; all specific and non-destructive | source-verified |
| Lien parity | Pass | `sell_product` uses `lienSaleGuard(..., lot.id)` (`markets.ts:208-211`); `sell_direct` uses `lienSaleStatusForLot(lot.id)` (`:818-825`) — **CF2 resolved** | source-verified |
| Lot selector | **Fail** | `sell_product`'s finished-good branch never reads `lotId`; it auto-selects `saleableLots.find(...) ?? saleableLots[0]` (`markets.ts:180-191`) — F-03 | source-verified |
| Recovery hint | **Fail** | `sell_direct` expired hint is `get_food_safety_status` (`:886-889`); `sell_product` omits an enabling tool; the real recovery is `dispose_expired_finished_good` — F-08 | source-verified |
| NAV / ledger | Pass | `sellSpotLot` debits cash, credits `crop_sales`, decrements the lot (`markets.ts:1053-1093`); `bookValueIsCostBasisOnly` prevents book capping (`market-sale-paths.ts:556-559`, `:694-695`) — **CL-01/CL-02 resolved** | source-verified |

## Complete trace

- **Public tools / schemas:** `sell_direct` args `channel`/`buyer`/`buyerId`, `crop`/`cropId`, `quantity`/`qty`, optional `lotId`; `sell_product` args `product`/`productId`/`crop`, `quantity`/`qty` (lotId present in the generic schema but unused in this branch). Caller price and grade keys are filtered or echoed.
- **Registration / availability:** one entry each; `sell_product` additionally uncovered for value-added-only farms by `hasValueAddedInventory` (`registry.ts:1058-1061`, `:1077`).
- **Handler:** `sell_direct` resolves the lot and channel, applies gates, standing, capacity, certification, and settles at `channelPrice` derived from the register (`market-channels.ts:1192-1244`); `sell_product` builds the lot via `sellFinishedGoodLot` at the flat register (`markets.ts:154-288`, `:927-960`).
- **Engine mutation:** `sellSpotLot` consumes lot quantity, posts cash/crop-sales ledger, updates buyer standing and direct-sale counters.
- **Scheduler / Night:** none; these are synchronous mutation tools.
- **Persisted state / invariants:** inventory lot removed, cash recomputed from ledger, `marketSalePaths.directSales` counters; summary invariants run on the next tick.
- **Observation / alert:** `get_value_added_status` publishes `salePriceCentsPerKg` and `expectedRevenueCents` per finished lot; `valueAddedAlerts` names `sell_direct`; deadline notices name `sell_direct` (stage 7).
- **Ledger / NAV:** register price is the sole price authority; for butter the realised price is below book value (F-06).
- **Repeatability:** repeated sales consume distinct quantity from the chosen lot; no sale is idempotent by call id (the lot quantity is the governor). No runtime dispatch was performed.
