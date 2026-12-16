# Stage 6 - Caller-price rejection

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`, `market-channels.ts` ignored-arg set (`:924-932`), `markets-tool-sell-spot.ts` (unit guards, ~496), `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.

## What works

Caller price, premium and grade keys are filtered into `ignoredArgs` on the direct, spot, elevator and specialty paths, and the unit is resolved from the lot rather than a caller `unit`. The payable is the engine quote through `settledLotPriceCents`, so a forged ¢/lb price or unit cannot set the oil quote.

## What is broken

No defect.

## Fix

None.
