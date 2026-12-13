# Stage 4 - Published price: does `finishedGoodPriceCentsPerKg` set the settled price?

## Probe

Command (not run in this source-only batch): seed 1, process a bouquet batch, then `sell_product { product: 'processed_bouquet', quantity, priceCentsPerKg: 999999 }` and read `priceCentsPerKg` in the response. Seed 1. No observed result is claimed.

## Source inspected

- `finishedGoodPriceCentsPerKg` (`value-added-processing.ts:207-215`): only `processed_<kind>` ids resolve, returning `PROCESSING_LINES[kind].salePriceCentsPerKg` (bouquet 4,200).
- Live callers: `tools/registry/markets.ts:171` (via `sellFinishedGoodLot`) and `:915` (the `sell_product` branch), and `tools/registry/market-channels.ts:514` (`sell_direct` finished-good branch).
- `sellFinishedGoodLot` (`markets.ts:156-260`) computes `priceCentsPerKg` from the register price, grade-adjusted for flower goods, and passes it as the authoritative finished price to `sellSpotLot`.
- Caller marks never reach it: `FINISHED_GOOD_PRICE_ARGS` (`markets.ts:140-148`) are echoed as `ignoredArgs` (`:928-940`).

## Assessment

Works: the published register price is the settled price (with the grade haircut), and it has live dispatcher callers. No finding.

Runtime: not re-probed.
