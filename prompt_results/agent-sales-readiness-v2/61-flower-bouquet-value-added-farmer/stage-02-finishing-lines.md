# Stage 2 - Finishing lines: are `PROCESSING_LINES` real, and is there a bouquet/wreath line?

## Probe

Command (not run in this source-only batch): seed 1, `build_processing_line { kind: 'bouquet' }`, harvest cut_flowers into bunches, `process_value_added_batch { lineId, lotId }`, then `sell_product { product: 'processed_bouquet' }`. Seed 1. No observed ledger delta is claimed.

## Source inspected

`PROCESSING_LINES` (`value-added-processing.ts:56-195`) includes the flower lines:

| line | capital | kg/day | labour min/kg | energy c/kg | yield | shelf life | sale price c/kg |
| --- | --- | --- | --- | --- | --- | --- | --- |
| bouquet | 1,800,000 | 160 | 40 | 60 | 0.92 | 10 d | 4,200 |
| wreath | 1,500,000 | 120 | 55 | 40 | 0.85 | 14 d | 3,600 |
| dried_flowers | 1,200,000 | 200 | 18 | 320 | 0.35 | 365 d | 5,800 |

Each takes `inputProductId: 'flower'` with `cut_flowers`/`sunflower_flowers` aliases. `processValueAddedBatch` (`:724-1010`) enforces an owned line, an accepted input, daily capacity, cash, and provenance, and posts the transformation cost (`inventory` debit / `cash` credit). The tool `process_value_added_batch` (`tools/registry/value-added-processing.ts:111-160`) is registered in `valueAddedToolEntries` (`:85`) and merged into the registry (`tools/registry.ts:163`).

## Assessment

Works. The prompt's premise that the lines are only cheese/butter/canning/freezing/curing does not match the current tree - bouquet, wreath and dried-flower lines are present and reachable. No finding.

Runtime: not re-probed.
