# Stage 5 — Monetization

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Tools: `harvest_perennial_block` then `sell_perennial_fruit`.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Lot identity | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (line 883) | source-verified | `FRUIT-<fieldId>-<yearIndex>`, duplicate-checked. |
| Book-value price | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` (lines 992-1100) | source-verified | Lot's quality-adjusted value is authoritative; no caller mark. |
| Instant-sale basis | `FRUIT_INSTANT_SALE_BASIS`, `isFruitInstantSaleBasis` (lines 280-300) | source-verified | Relabelled lot → `INSTANT_SALE_ONLY`. |
| Quality gate | `FRUIT_REFUSED_GRADES` (line 267), sell lines 1055-1057 | source-verified | `sample` → `QUALITY_REFUSED`; only paid disposal clears. |
| Lien gate | `src/farmbench/engine/lender.ts#lienSaleGuard` called at line 1058 | source-verified | Pledged collateral needs release. |
| Inventory consumption | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | source-verified | Lot consumed once. |
| Cash posting | sell handler | source-verified | Ledger cash/other income. |

## Trace

- Exposed: `sell_perennial_fruit` registered.
- Reachable: a bearing block must have been harvested this year.
- Executed: sale consumes the lot and posts cash.
- Effective: price is the lot's own value; caller price is rejected/ignored.
- Observable: `NO_SUCH_LOT`, `INSTANT_SALE_ONLY`, `QUALITY_REFUSED`, lien block.
- **Boundary:** for apple/grape/peach/cherry there is no harvest before year 365, so no saleable lot exists in-year.

## Verdict

**Partially functional (source-supported).** The sale path is sound and caller-price-proof, but unreachable in-year for four crops (F17-A). Runtime not re-probed.
