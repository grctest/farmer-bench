# Stage 7 - Caller price

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`, `src/farmbench/tools/registry/markets.ts` sell_product path, `src/farmbench/tools/registry/market-channels.ts:924-932` (`FINISHED_GOOD_PRICE_ARGS`).

## What works

`IGNORED_SALE_PRICE_ARGS` and `FINISHED_GOOD_PRICE_ARGS` are filtered into `ignoredArgs` on both sale paths; the finished-good price is `finishedGoodPriceCentsPerKg(product)` adjusted by the persisted grade. A caller price, grade or premium argument cannot set the amount. A replay is guarded by the batch/lineage checks and the sale's lot key.

## What is broken

No defect: the caller price is rejected and reported, and the grade comes from the lot.

## Fix

None.
