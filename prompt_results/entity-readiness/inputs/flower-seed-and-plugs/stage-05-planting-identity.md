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

The explicit-`seedLotId` fast path inside `seedLotsForPlantOrder` (`input-market.ts:1383`) skips product-id and unit checks. Correction from the enhancement pass: the whole-field `plant` handler independently rejects a named lot whose `productId` is not `seed-<crop>`/`seed-<crop>::<variety>` (`registry-work-order-planting.ts:1098-1111`), so a plug lot cannot be consumed there. The zoned planting handler has no equivalent check (`registry-work-order-planting.ts:2064-2066,2088-2102,2119-2128`), so a named plug lot (unit `cell`) or an oilseed `seed-sunflower` lot can be consumed 1:1 as seed for a flower crop on that path (NEW-01). Without an explicit id, a plug lot never matches because its product is `plug-cut_flowers`, not `seed-cut_flowers`, and its unit `cell` ≠ `seeds`.

No silent alias exists between the flower crops themselves through the normal matching path; the defects are the plug SKU unit/identity gap and the named-lot bypass in the zoned handler.

**Stage 5 verdict: Partially functional.** Seed SKUs are identity-bound and safe on the whole-field path; the zoned path accepts an arbitrary named lot, and plug lots have no unit conversion.
