# Stage 7 - Milk and block: are both outputs real saleable products?

## What the loop needs

The stage name suggests two products (milk and a "block" product). The audit checks whether both are real saleable outputs with settled value.

## Source trace

- `src/farmbench/engine/dairy-operations.ts#milkAndBlock` (786-840) is a **milking gate**, not a product pair: it returns `{milkKg, dumpedKg, somaticCellCount, saleBlocked, blockReason}`. "Block" is the sale-block reason (`WITHDRAWAL`/`TEMPERATURE`/`SCC`/`OK`). Callers: collect (`registry-livestock.ts:1683`), sale (`registry-livestock-sales.ts:1020`), per-cow aggregation (`livestock-cohorts.ts:1108`).
- The milk product is real and saleable (Stages 2-6).
- The second dairy output is a finished good, not a "block": `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` defines `cheese` (input `milk`, 11% yield, 8,500 c/kg) and `butter` (4.5% yield, 9,500 c/kg), processed through the value-added batch tool and sold as `processed_*` lots.

## What works

Milk is a real settled output, and cheese/butter are real value-added outputs with their own sale prices and shelf lives.

## What is broken or missing

Nothing functional - the stage's premise is a naming misread (F-18-05). `milkAndBlock` has no second product; an auditor looking for a "block" product will not find one. The finished-good path also requires `traceabilityComplete` on the source lot (`value-added-processing.ts:549`), which milk lots satisfy through their herd origin.

## Fix

None in code. Record in the audit notes that `milkAndBlock` is a gate and that cheese/butter are the second outputs.
