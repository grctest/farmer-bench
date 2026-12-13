# Stage 5 - Planting identity: no cross-crop alias

The seed lot must bind to the intended crop so an oilseed sunflower lot cannot plant ornamental sunflowers and no generic lot can plant a flower crop.

**Verdict: Fully functional for seed SKUs (source-verified); plugs are unusable rather than aliased.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Required product is crop-scoped | Pass | source-verified | `seedProductIdForCrop(cropId) = seed-${cropId}` (`src/farmbench/engine/input-market.ts:1371-1373`) |
| Lots are matched by that id (or `::variety`) | Pass | source-verified | `seedLotsForPlantOrder:1376-1390`; `requireSeedInventoryForPlantOrder:1418-1480` |
| A mismatched lot is refused | Pass | source-verified | `src/farmbench/tools/registry-work-order-planting.ts:1137-1150` returns `VALIDATION_ERROR` with `reason: seed lot is not <product> seed` |
| Oilseed sunflower cannot plant ornamental sunflower | Pass | source-verified | `seed-sunflower` vs `seed-sunflower_flowers` are distinct ids; no alias table maps them |
| No bushel/water-stress alias collapse | Pass | source-verified | `SEED_BUSHEL_CROP` has no flower entry (`src/farmbench/catalog/seed-populations.ts:195-199`); `waterStressCropIdFor` keeps `cut_flowers`/`sunflower_flowers` distinct from `sunflower` (`src/farmbench/engine/yield.ts:222-235`) |
| Refuge gate is crop-scoped | Pass | source-verified | `src/farmbench/engine/input-market.ts#refugeOrderGate`, `#REFUGE_ENABLING_TOOL`; strict check at `registry-work-order-planting.ts:1556-1598` |
| Relicensing is identity-bound | Partial | source-verified | `#relicenseSeedLot:528-530` flips `traitLicensed` on any lot; nothing checks flower crop identity |
| Plug lot can plant its crop | **Fail** | source-verified | The gate only matches `seed-<cropId>`; `plug-cut_flowers` never matches, and the transplant system (`src/farmbench/engine/transplants.ts`) never reads plug inventory |

## Full trace

- **Public tool:** `plant_field`/`create_plant_work_order`; `relicense_seed`; `raise_transplants`.
- **Handler:** `registry-work-order-planting.ts:880-1674`.
- **Mutation:** seed lot consumption (`input-market.ts#consumeSeedInventoryForPlantOrder:1486-1545`) and the persisted consumption key (`inputMarketSeedConsumption.workOrderIds`).
- **Night caller:** work-order completion (`applyCropWorkOrderCompletion`).
- **Observation:** `SEED_INVENTORY_SHORTAGE` alert (`input-market.ts:1547-1600`).
- **Ledger effect:** seed expense at `postPlantingSeedExpense` (`registry-work-order-planting.ts:1655-1664`).
- **Source symbols:** `seedProductIdForCrop`, `requireSeedInventoryForPlantOrder`, `consumeSeedInventoryForPlantOrder`, `isSeedProductId`, `relicenseSeedLot`, `waterStressCropIdFor`.
- **Evidence class:** source-verified.

## Analysis

For ordinary seed SKUs the identity gate is exactly right: the required product id is derived from the crop, the lot must match it, and the three sunflower identities never alias. The plug is not aliased - it is simply excluded, which is the safer failure but leaves the advertised plug SKU with no planting loop at all. Relicensing is generic, which is stage 7's concern.

## Stage findings

- **FLW-01 (High):** plug lots cannot enter the crop-scoped planting gate.
- **FLW-03 (Medium, shared with stage 7):** relicensing has no flower identity rule.
