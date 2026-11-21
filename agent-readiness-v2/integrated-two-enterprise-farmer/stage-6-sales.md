# Stage 6 — Sales (two outputs, two lots, independent cash)

The season ends only when both enterprise outputs settle to cash through their proper tools, without one domain drawing down the other's lot.

## Intended behavior

`lat.md/events-markets.md#Markets and prices` says `sellSpot`/`sellSpotLot` settle the explicitly graded lot by id so grade/drying/inventory cannot split across two lots. `lat.md/tool-catalog.md#Markets and logistics` says `sell_spot` is the crop path and `sell_product` is livestock-only, with a redirect for crop products. `lat.md/enterprise-economics.md#Chains and sale paths` and `lat.md/compliance-trade.md#Food safety` describe grade-adjusted prices and withdrawal/traceability gates.

## What works now

- **Crop sale settles independently.** `sell_spot` selects a lot by `productId`/`lotId` and calls `sellSpotLot`, decrementing that exact lot's quantity/value, mutating `finance.cashCents` and posting a balanced cash/storage/`crop_sales` ledger (`src/farmbench/tools/registry/markets.ts`, `src/farmbench/engine/markets.ts`). It never reads `state.livestock`/`state.apiary`.
- **Delivery enforcement is opt-in**, so a standard run no longer rejects every harvested lot as undelivered (`src/farmbench/engine/market-system.ts:47-65`: `state.elevator`, `configId` containing `delivery`, or an explicit override). F2 removed the "zero crop revenue" symptom (`agent-readiness/implementation-status.md#F2`); the published baseline no longer reports a rejected lot.
- **Livestock/honey sale settles independently.** `sell_product` delegates to `sellLivestockProduct`, which filters lots by `productId`+`unit`, decrements matching lots pro-rata, posts a balanced ledger and recomputes cash (`src/farmbench/tools/livestock/registry-livestock-sales.ts:102-...`). Honey's `HNY-*` lot and crop's `L-*` lot stay separate.
- **Grades and premiums reach cash.** `sellLivestockProduct` applies grade, certification, welfare, buyer, milk-component and honey-grade multipliers (`registry-livestock-sales.ts:182-201,464-470`); `market-sale-paths.ts#qualityAdjustedPriceCents` and the extended `GRADE_DISCOUNTS` table pay settled lot value on crop paths (IE-6 FIXED, `lat.md/enterprise-economics.md#Chains and sale paths`).
- **Cull/meat lots now exist.** `process_livestock` mints catalog-priced `cull-cow`/`beef-calf`/`spent-hens`/`lamb`/`pork`/`graded-carcass` lots that `sell_product` accepts (`src/farmbench/tools/registry/animal-care.ts:738-774`). The v1 "sell_product advertises ids with no lots" gap is closed.
- **Lot identity is explicit and namespaced** — `L-` crop, `L-PASTURE-` feed, `LIV-` milk/eggs, `HNY-` honey, `WOOL-`, `VAL-LOT-` — and settlement targets a concrete `lot.id` (`src/farmbench/engine/state/storage-state.ts`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`).

## What is broken or missing now

1. **Profitability is not achieved (IE-8 STILL-OPEN).** Seed-1 reference: opening NAV 27,486,000¢ → terminal 21,936,166¢, `profitCents: -5,549,834`, `profitable: false` (`docs/reference/scripted-year-baseline.json:16-24`). Seeds 2/3 also negative. The fixed-cost/yield calibration remains open (`agent-readiness/implementation-status.md#Remaining work...`; `lat.md/validity-evidence.md#Baselines`).
2. **No two-enterprise driver or baseline (IE-8).** The only shipped drivers are `noop_loop` / `scripted_farm_year` (`src/farmbench/cli/commands/run.ts`), and the scripted driver plants corn/soy and collects eggs (`src/farmbench/runner/scripted.ts:542-562,705-740`). "Both outputs settle in one season" is not demonstrated for cattle+crop or bees+crop.
3. **Home-grown hay/silage still has no sale path (IE-9 residual).** `manage_pasture cut` creates `productId: 'hay'|'silage'` feed lots (`src/farmbench/tools/registry/field-work.ts`), but `sellLivestockProduct` rejects category `feed` and `sell_spot` only accepts crop ids. Forage remains a cost center despite `foragePriceFactor` (`lat.md/crop-operations.md#Harvest losses and field history`).
4. **`settle_elevator` has a calculator-only success path (IE-11).** Without `lotId` it returns `OK` + `{calculator:true}` with no ledger (`src/farmbench/tools/registry/logistics.ts`), which an agent can mistake for settlement.
5. **Coarse lot aggregation ignores productId (IE-14).** `storedQuantityInStructure` and `storedQuantityByUnit` sum by structure/unit only (`src/farmbench/engine/storage-logistics.ts:102-125`), so a bin holding crop grain and feed hay can be read as full grain capacity.
6. **Manure sale bypasses lots (IE-9).** `haulManure(sell=true)` credits cash directly with a hardcoded rate and no lot (stage 4).

## Verification

Published baseline (`docs/reference/scripted-year-baseline.json`) plus source verification of sales paths. Seed-1 probe inventory after forage cut/hay feed showed a distinct `L-PASTURE-*` hay lot alongside the opening input lots, with no cross-domain lot merging. No live model provider used.

## Exact fixes

- Extend `sellLivestockProduct` to accept `category === 'feed'` lots in `kg`, or add a dedicated feed-sale tool; surface `foragePriceFactor` in settlement.
- Make `settle_elevator` require `lotId` for settlement or return a distinct `CALCULATOR_ONLY` code.
- Add `productId`/`unit` filters to `storedQuantityInStructure`/`storedQuantityByUnit` (`src/farmbench/engine/storage-logistics.ts:102-125`) and pass them from `src/farmbench/tools/registry/storage.ts`.
- Ship deterministic two-enterprise drivers with published fixed-seed baselines and calibrate until both sale paths settle in-season at positive NAV.
