# Stage 2 - Finishing lines

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (56-196), `#isProcessingLineId` (548), `#buildProcessingLine` (739), caller `src/farmbench/tools/registry/value-added-processing.ts:101`.

## What works

The flower lines are published and live:

| Line | Capital | Capacity | Labour min/kg | Yield | Shelf life | Price/kg |
|---|---|---|---|---|---|---|
| `bouquet` | 1,800,000c | 160 kg/day | 40 | 0.92 | 10 days | 4,200c |
| `wreath` | 1,500,000c | 120 kg/day | 55 | 0.85 | 14 days | 3,600c |
| `dried_flowers` | 1,200,000c | 200 kg/day | 18 | 0.35 | 365 days | 5,800c |

`buildProcessingLine` is called by the `build_processing_line` tool, posts capital, appends a NAV-bearing structure and refuses a duplicate kind. `isProcessingLineId` gates the id. The flower lines accept `cut_flowers`/`sunflower_flowers` through `inputAliases`/`FLOWER_INPUT_IDS`.

## What is broken

The yields, costs and prices are code literals tagged "provisional estimate/low" in the doc comment, not catalog data; and `MAX_PROCESSING_LINES` (6) means a farm cannot own all nine line kinds simultaneously.

## Fix

Move the line register into the catalog with provenance, or publish the provisional register in `PROVISIONAL_REGISTER`.
