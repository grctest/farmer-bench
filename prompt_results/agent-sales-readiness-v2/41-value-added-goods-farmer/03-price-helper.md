# Stage 3 - Price helper

Does `finishedGoodPriceCentsPerKg` have live callers and set the price the sale
settles from?

## What works

- `finishedGoodPriceCentsPerKg` (`src/farmbench/engine/value-added-processing.ts:207-215`)
  returns the line's `salePriceCentsPerKg` for a `processed_<kind>` product and
  `undefined` otherwise.
- Live callers:
  - `sellFinishedGoodLot` (`src/farmbench/tools/registry/markets.ts:171`), the
    product sale path;
  - `sell_product` dispatch into that helper (`markets.ts:915`);
  - `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:514`),
    which treats a finished good as a channel crop;
  - `get_value_added_status` (`value-added-processing.ts:245`).
- The price is passed to `sellSpotLot` as `priceCentsPerKg` with
  `priceIsStateDerived = true` and an authoritative reference
  (`markets.ts:247-260`), so it really is the settled price.

## What is broken or missing

- **Static register, no market movement.** The price never changes with season,
  supply, buyer standing or grade (except the flower grade haircut at
  `markets.ts:196-205`). A 365-day run cannot see a price move.
- **No margin disclosure.** The register price is not compared with the batch's
  booked cost, so the agent cannot see the realized margin per lot from one
  read; `get_value_added_status.expectedRevenueCents`
  (`value-added-processing.ts:250-260`) is price × quantity, not margin.
- **The helper does not validate that a finished-good lot exists.** It maps the
  product id only; callers do the inventory check.

## How to fix

1. Price finished goods from a market/provisional authority with a bounded
   seasonal or demand adjustment, or explicitly publish `fixed` provenance.
2. Add `expectedMarginCents = expectedRevenueCents - valueCents` to the status
   readout.
3. Keep the inventory/lot resolution in `sellFinishedGoodLot` and document the
   helper as price-only.
