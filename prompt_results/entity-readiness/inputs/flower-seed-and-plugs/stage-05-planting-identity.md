# Stage 5: Planting identity — no cross-crop alias

## Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Seed product for plant order | `seedProductIdForCrop(cropId) = seed-${cropId}` | `engine/input-market.ts:1371-1373` | source-verified |
| Lot matching | by explicit `seedLotId`, else unit, else `productId` / `productId::variant` | `input-market.ts:1376-1390` | source-verified |
| Plant-order gate | `requireSeedInventoryForPlantOrder` (insufficient → `INSUFFICIENT_INVENTORY`, enabling `order_input`) | `input-market.ts:1418-1480` | source-verified |
| Once-only consumption | `consumeSeedInventoryForPlantOrder`, work-order id persisted on `inputMarketSeedConsumption` | `input-market.ts:1486-1545` | source-verified |
| Planting calls the gate | `registry-work-order-planting.ts:1516, 1574, 2101` | source-verified |
| Refuge gate | `refugeOrderGate`, `REFUGE_ENABLING_TOOL='order_input'` | `input-market.ts:1154-1330` | source-verified |
| Relicense | `relicenseSeedLot` returns new record with `traitLicensed: true` | `input-market.ts:528-530` | source-verified |
| Bushel alias table | `SEED_BUSHEL_CROP` does not include flower ids | `seed-populations.ts:89-98` | source-verified |

Cross-crop aliasing is prevented for the three sunflower-ish identities because the plant-order seed product is derived from the canonical crop id (`seed-sunflower`, `seed-sunflower_flowers`, `seed-cut_flowers`) and the lot is matched on that exact `productId` (or `productId::variety`). An oilseed `seed-sunflower` lot cannot satisfy a `sunflower_flowers` plant order, and vice versa. `SEED_BUSHEL_CROP` is not extended to the flower ids, so bushel seed-count logic is not substituted for flowers.

The one hole is the explicit-`seedLotId` fast path at `input-market.ts:1383`: when a caller names a lot id, the product-id and unit checks are skipped entirely. Combined with the `plug-*` SKUs (unit `cell`, `isSeedProductId` false) this means a plug lot named explicitly passes the gate, and its `cell` quantity is compared to and debited as if it were `seeds` (1 cell : 1 seed), with no tray→plants conversion anywhere in the codebase (no TS reference to `cell`). Without an explicit id, a plug lot never matches because its product is `plug-cut_flowers`, not `seed-cut_flowers`, and its unit `cell` ≠ `seeds`.

No silent alias exists between the flower crops themselves; the defect is a unit/identity gap on the plug SKU, not a cross-crop collapse.

**Stage 5 verdict: Partially functional.** Seed SKUs are identity-bound and safe; plug lots are mismatched by product id and unit and can only be consumed 1:1 as seeds via an explicit lot id.
