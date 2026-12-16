# Stage 7 - Tool and catalog wiring

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/catalog/data/markets/markets.json` (florist_direct 101-116, flower_cull 117-126), `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, `src/farmbench/tools/registry/markets.ts#sell_product`, `flower-quality.ts#flowerLotGrade` (225).

## What works

The florist channels are in the catalog with bunch units and florist grade lists, and `sell_direct`/`sell_product`/`sell_forage`/`settle_elevator` all route through the shared grade table. Provider schemas expose the lot id and quantity, and caller price aliases are filtered at the schema layer (`REJECTED_PRICE_ARG_KEYS`).

## What is broken

`flowerLotGrade(cropId, grade)` builds a composite like `cut_flowers:florist_a`, but it has no caller and such a composite would miss `GRADE_DISCOUNTS` (falling to the 5% default) if it were ever stamped as a lot grade. Dead helper with a trap.

## Fix

Either delete `flowerLotGrade` or make `gradeDiscountRate` parse the composite and use the embedded grade.
