# Stage 7 - Caller-price rejection

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`, `src/farmbench/tools/registry/market-channels.ts` ignored-arg set (`:924-932`), `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.

## What works

A caller-supplied close, price, grade or premium is never used: the sale tools filter those keys into `ignoredArgs`, and the payable comes from the engine quote (market close, grade, standing, caps) through `settledLotPriceCents`. A forged close cannot move cash.

## What is broken

No defect.

## Fix

None.
