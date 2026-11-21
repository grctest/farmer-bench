# Stage 6 — Sale

## Intended behavior

`lat.md/events-markets#Markets and prices` says `sell_spot` settles an explicitly graded lot by id through `sellSpotLot`, so grade/drying/inventory math cannot split across lots; `lat.md/marketing-channels#Direct channels` describes direct/CSA premiums; `lat.md/enterprise-economics#Chains and sale paths` and `lat.md/marketing-channels#Elevator and freight` cover grade-adjusted price and freight. `lat.md/tool-catalog#Markets and logistics` notes `sell_product` is livestock-only and redirects crop products.

## What works now

Seed-1 probes:

- `sell_spot {crop:'potato', lotId:'L-WO-002', quantity:120, scheduleHaul:true}` in the **Evening** phase returns `OK`: `priceCentsPerUnit:1266`, `effectivePriceCentsPerUnit:1241`, `grade:'US No. 2'`, `paidQuantity:120`, `grossRevenueCents:148920`, `dryingFeeStatus:'not_applicable'`, `netRevenueCents:145547`. The same path settled the beet `t` lot for `netRevenueCents:1348751`. Cash is credited through the ledger. Grade and settled value drive the price (`src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents`, `#settledLotPriceCents`; `src/farmbench/tools/registry/markets.ts:197-220,330-403`).
- `sell_direct {crop:'potato', channel:'direct_local', quantity:120}` returns `OK` with a real premium-adjusted settlement (`priceCentsPerUnit:1241`, `revenueCents:148920`, standing 70→72). `direct_local`, `direct_csa`, `food_hub` and `coop_contract` include root crops in their `crop_ids`. `sell_direct` now prices from settled lot value via `settledLotPriceCents` (`src/farmbench/tools/registry/market-channels.ts:21,522-530`) — v2 RC8 settlement fixed.
- `sell_spot` must be called in the Evening phase (`PHASE_NOT_ALLOWED` otherwise) and needs an explicit positive `quantity` when `lotId` is given (`numberArg` default 0; `assertSaleAmounts` at `src/farmbench/engine/markets.ts:505-512`). The prompt cheat sheet now lists `sell_spot: ['crop','lotId','qty','scheduleHaul']` (`src/farmbench/providers/prompt.ts:123`), closing v2 RC7.
- Freight/delivery: `scheduleHaul:true` books delivery when enforcement is on (`src/farmbench/tools/registry/markets.ts:272-315`), and `deliverySlots` are deduped via `new Set` (`storage.ts:1445-1451`).

## What is broken or missing now

**RC8b — still-open, Low: channel and bin-spoilage residuals.** These do not block the core root sale but remain inconsistent:

- `sell_product` still redirects crop lots to `['sell_spot','settle_elevator']` (`src/farmbench/tools/registry/markets.ts:1104`), although `haul_load` refuses non-`bu` lots, so `settle_elevator` is unreachable for a `cwt`/`t` root lot. An agent following the redirect literally would hit a dead end.
- `sell_direct` selects the first matching lot by `productId` (`src/farmbench/tools/registry/market-channels.ts:306-311`); it cannot target a specific graded/stored `lotId`, so a farmer with multiple root lots cannot choose which one to sell direct.
- Bin preparation / mixing spoilage (`src/farmbench/engine/storage-logistics.ts#BIN_PREP_MULTIPLIER_*`, `#binMixingSpoilageShare`) remains grain/ Bu-shaped; root lots use the separate `ROOT-STORE` capacity/spoilage path and do not consume bin-prep/baiting actions.

## Exact fixes

- `src/farmbench/tools/registry/markets.ts:1104`: make the redirect root-aware — emit `['sell_spot','sell_direct']` when the matched lot's unit is a root weight unit, keeping `settle_elevator` only for `bu` grain lots.
- `src/farmbench/tools/registry/market-channels.ts:306`: honour an optional `lotId`/`lot_id` argument when selecting the lot for `sell_direct`, mirroring `sell_spot`'s `requestedLotId` lookup, and price it with `settledLotPriceCents` as today.
- Either extend `storage-logistics.ts` bin-prep/mixing spoilage to root weight units, or scope `lat.md/crop-operations#Hauling and storage` explicitly to grain so the docs stop implying root bin economics.
