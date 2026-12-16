# flower seed and plug SKUs - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity, catalog and discovery
Gates: E pass, R pass, X pass, F partial, O pass, S pass, P pass.

| Claim | Source symbol | Class |
|---|---|---|
| Four flower seed/plug rows exist | `src/farmbench/catalog/data/products/seed.json` | source-verified |
| Plug rows are not accepted by `isSeedProductId` | `src/farmbench/engine/input-market.ts#isSeedProductId` | source-verified |

Finding FL-01 (Medium): `plug-*` ids are purchasable but outside the seed identity the planting path checks, so a plug lot cannot be planted. Fix: admit plug ids in `isSeedProductId` (or a sibling `isPlugProductId`) and consume them at plant order.

## Stage 2 - Seed populations and planting rates
Gates: E/R/X/F/O pass; S partial. Population bands exist, but `createCropStand` does not take the flower band as its target (FLW-02). Fix: apply the band at stand creation.

## Stage 3 - Ordering, quote, lead time and deposit
All gates pass. `supplierQuotedUnitPriceCents`, `seedOrderDepositCents`, `placeInputOrder`, `inputDeliveryEtaTick`, `deliverDueInputOrders`.

## Stage 4 - Inventory, delivery and lot creation
All gates pass. `mintOrderedSeedLot`; `cancelInputOrder` rolls back.

## Stage 5 - Planting identity
All gates pass. `requireSeedInventoryForPlantOrder` plus `SEED_BUSHEL_CROP`/`waterStressCropIdFor` do not alias the flower ids to the oilseed.

## Stage 6 - Seed expense and enterprise budget
All gates pass. `seedCostCentsPerAcre`, `cropEconomicIndicators`, `grossRevenueCentsPerAcre` (bunch basis), one ledger posting.

## Stage 7 - Saved seed and relicensing
Gates: E/R/X/F/O pass; S partial. `SAVED_SEED_PRICE_SHARE`/`relicenseSeedLot` are live; no flower saved-seed/hybrid guard exists (FLW-03).

## Stage 8 - Observation and enabling tool
All gates pass. `inputMarketObservation` seed-shortage alerts name `order_input`; the plant tool is the enabling step.

## Stage 9 - Failure modes and recovery
All gates pass. Unknown SKU, insufficient cash, cap, deposit without delivery, cancelled order, wrong-crop lot, no seed at plant and rejected refuge each refuse specifically.

## Stage 10 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed flower seed run executed.
