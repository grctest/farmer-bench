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
