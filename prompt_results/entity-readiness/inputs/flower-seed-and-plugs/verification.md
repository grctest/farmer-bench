# Verification — flower seed and plugs

## Fixed evidence setup
- Seed: **42**
- Ruleset: **current** (working tree)
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime: **not re-probed** (no dispatcher probe authorized; `bun test`, check chain, model provider and lat CLI not run).

## What was verified (source-verified)
- `CROP_IDS` includes `cut_flowers`, `sunflower_flowers`; `FLOWER_CROP_IDS` matches; `isCatalogCropId` is a pure membership test (`catalog/schemas.ts:43-93`).
- Flower crop JSON and `seed-*`/`plug-*` product rows exist (`catalog/data/crops/*.json`, `catalog/data/products/seed.json`).
- Population bands exist for both flower crops; `seedRateSeedsPerAcre` resolves `seeds/ac` directly (`catalog/seed-populations.ts`).
- `planterPopulationFactor` from `seedUnits/(rate·acres)` reaches `createCropStand` and yield (`engine/crop-completion.ts:788-791,930-934,1010,1102-1136`).
- `placeInputOrder` derives the quote from catalog/shock/macro/standing, posts prepaid→cash once, schedules delivery with lead rollover, enforces stock caps and rationing (`engine/input-market.ts:595-1022`).
- `deliverDueInputOrders` mints one unique lot per delivery and reconciles prepaid→inventory (`input-market.ts:1048-1133`).
- `requireSeedInventoryForPlantOrder` / `consumeSeedInventoryForPlantOrder` gate and consume seed once by work-order id (`input-market.ts:1418-1545`).
- `grossRevenueCentsPerAcre` uses bunch basis for both flower crops; `seedCostCentsPerAcre` uses `seed-cut_flowers`.

## What could not be verified
- Runtime dispatcher success for any flower order/plant cycle (not probed).
- Profitability of flower seed/plugs over a full season (all provenance estimate/low; no fixed-seed run).
- Plug-tray agronomy (cells→plants) beyond the product note.

## Queries used (rg patterns)
- `cut_flowers|sunflower_flowers|flower_seed|seedPopulationForCrop|seedRateSeedsPerAcre|isSeedProductId|requireSeedInventoryForPlantOrder|mintOrderedSeedLot|relicenseSeedLot|SEED_ORDER_DEPOSIT_PCT|SAVED_SEED_PRICE_SHARE`
- `createCropStand|finalStandSeedsPerAcre|varietiesForCrop|rankVarieties`
- `plug-|plug_|"cell"|'cell'`
- `seedCostCentsPerAcre|grossRevenueCentsPerAcre|cropEconomicIndicators|provenanceGaps`
- `inputMarketObservation|seedShortageAlerts|inputOrdersInTransitCents`
- `tmrMix|mixedComponents`

## Evidence-class summary
- source-verified: all findings F-09-01 … F-09-07.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none relied on.

## Enhancement pass

Re-verified every finding against the current tree; runtime not re-probed (same fixed setup: seed 42, current ruleset, standard diversified farm, 365 days).

- Re-verified in source: `catalog/schemas.ts:43-93`; `catalog/data/products/seed.json:245-308`; `catalog/data/crops/cut_flowers.json`, `sunflower_flowers.json`; `catalog/data/varieties/varieties.json:94-133`; `catalog/seed-populations.ts:68-86,105-183,203-221,229-265,268-281`; `catalog/economics.ts:61-120,167-216`; `engine/input-market.ts:303,419-421,516-522,528-530,573,824-831,1333-1340,1371-1389,1418-1545`; `engine/varieties.ts:30-192,279-327`; `engine/crop-completion.ts:788-799,1006-1034,1120-1123`; `engine/transplants.ts:18-67`; `engine/diversified-enterprises.ts:303-327`; `tools/registry-work-order-planting.ts:694-708,1014-1048,1098-1111,1504-1517,1651-1658,2064-2102,2119-2128`; `tools/registry/inputs.ts:540-599`.
- Corrected: F-09-01 (raw-lot-id caveat only applies to the zoned path; `seedUnit` already carried) and F-09-03 (High → Medium; catalog variety selection/premium are wired, engine list is not).
- New: NEW-01 (zoned planting named-lot identity bypass).
- Could not be verified: runtime dispatcher success, 365-day profitability, and any tray→plants behaviour for `plug-*` SKUs (there is no code to probe).
- Grep/read queries used: `isSeedProductId`, `seedProductIdForCrop`, `seedLotsForPlantOrder`, `SeedPlantOrderRequest`, `seedUnit`, `seedUnits`, `transplantBatch|transplantCells|TRANSPLANT_CROPS`, `rankVarietiesCanonical|rankVarieties|varietiesForCrop`, `finalStandSeedsPerAcre|targetPlantsPerAcre`, `\\bcell\\b`, `seedLotId`, `SAVED_SEED_PRICE_SHARE`, `SEED_ORDER_DEPOSIT_PCT`.
- Evidence-class summary: source-verified for every re-checked claim; no committed-artifact, runtime-probed or historical evidence used.
