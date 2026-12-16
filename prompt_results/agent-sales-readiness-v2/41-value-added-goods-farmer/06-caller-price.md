# Stage 6 — Caller price

Question: is a caller-supplied price rejected in favour of the engine-published price?

## What works

- **source-verified** The price is always `finishedGoodPriceCentsPerKg(product)` (or the flower grade-adjusted value); the tool never reads a caller price for settlement (`src/farmbench/tools/registry/markets.ts:172-203`).
- **source-verified** Caller keys in `FINISHED_GOOD_PRICE_ARGS`, `IGNORED_SALE_PRICE_ARGS` and `grade` are reported in `ignoredArgs` (`markets.ts:932-937`).
- **source-verified** `sellSpotLot` is called with `priceIsStateDerived = true` and `authoritativePriceCentsPerUnit = priceCentsPerKg`, so the anti-mint clamp uses the same register price (`markets.ts:245-260`).
- **source-verified** The direct-channel finished-flower path also prices from the register, not from the caller (`market-channels.ts` finished branch).

## What is broken

- **source-verified** The caller price is ignored, not rejected: the tool returns `OK` and echoes `ignoredArgs`. An agent that supplied a price gets no error, only the echo.

Fix: return `INVALID_SALE` naming the price field, as the livestock product path does.
