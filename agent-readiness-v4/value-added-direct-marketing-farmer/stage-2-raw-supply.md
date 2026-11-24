# Stage 2 — Raw supply (v4)

**Works.** `collect unit:'kg'` normalizes milk at `src/farmbench/tools/livestock/registry-livestock.ts:581-648` using `rawInputProductId` (`src/farmbench/engine/value-added-processing.ts:174`); `process_livestock` mints catalog-priced cull/meat lots that the curing line accepts via alias matching (`:361`). `processHarvestLot` upgrades harvested crops into a separate positive-quantity graded lot (`src/farmbench/engine/postharvest.ts:228-247`, N-2 FIXED).

**Broken.** Raw-meat `collect` is still dead: `resolveProductUnitDraw(..., isRawMeatCollect)` (`registry-livestock.ts:234,239,645`) reads `productUnitsByProductId`, which no public tool writes for meat. No tool mints a `produce` kg lot, and a freshly bought dairy herd has no lactation state (F-02). Canning/freezing raw-input reachability is not probe-verified (N-1).

**Fix.** Derive raw-meat output from herd state or add a `dress` action; add `buy_raw_lot`/`deliver_as_lot` for produce; add lactation state to `buy_livestock`.
