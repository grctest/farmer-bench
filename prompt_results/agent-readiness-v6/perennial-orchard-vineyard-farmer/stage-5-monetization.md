# Stage 5 - Monetization

Verdict: **Fully functional for a bearing block** (unreachable for multi-year profiles inside the horizon - stage 7).

Goal: harvest then sell the fruit lot with real grade/value, caller-price rejection, lien gate, inventory consumption, cash posting, and refusal before bearing or after the annual harvest.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Harvest tool | `harvest_perennial_block` (`src/farmbench/tools/registry/perennial-blocks.ts:361`) | source-verified |
| Sale tool | `sell_perennial_fruit_lot` (`:425`) | source-verified |
| Sale engine | `sellPerennialFruitLot` (`src/farmbench/engine/perennial-blocks.ts:1325` region) - takes a real `lotId`, refuses flower/floral-product codes via `FRUIT_FLOWER_LOT_CODE` (`:1162`), stamps `saleBasis: 'instant-sale'` with no holding window, settles at book value | source-verified |
| Lien | structure is the block's collateral; sale/removal checks `lienSaleGuard` (`:1355`) and returns `SALE_REQUIRES_LIEN_RELEASE` | source-verified |
| Caller price | no caller price argument is read; settlement is engine-owned | source-verified |
| Inventory | lot consumed exactly through the inventory array | source-verified |
| Cash | balanced ledger posting, `finance.cashCents` derived from the ledger | source-verified |
| Before bearing / after harvest | harvest refuses on juvenile stand, establishment day and already-harvested year | source-verified |

## Gate Results

All applicable gates pass on the source trace. The economic gate is deferred to stage 7.

No findings at this stage.
