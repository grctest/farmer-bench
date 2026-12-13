# Stage 7 - Caller price: is a caller mark rejected in favour of the register price?

## Probe

Command (not run in this source-only batch): seed 1, `sell_product { product: 'processed_bouquet', quantity: 5, priceCentsPerKg: 1 }` and read `ignoredArgs`/`priceCentsPerKg`. Seed 1. No observed result is claimed.

## Source inspected

- `FINISHED_GOOD_PRICE_ARGS` (`markets.ts:140-148`): price, priceCents, price_cents, priceCentsPerKg, pricePerKg, unitPriceCents.
- `sell_product` finished branch collects those plus `IGNORED_SALE_PRICE_ARGS` and `grade` into `ignoredArgs` (`:928-940`); the settled price is the register price.
- `sell_direct` does the same (`market-channels.ts:915-925`).
- `process_value_added_batch` also ignores caller `grade`/`priceCents`/`valueCents` and reports them (`tools/registry/value-added-processing.ts:152-160`).

## Assessment

Works for authority (the caller mark never settles), but it is the "caller-supplied price" defect class in its weak form (F2, low): the argument is silently ignored and echoed rather than rejected with `VALIDATION_ERROR`. Fix: closed argument schemas or an explicit rejection for price keys.

Runtime: not re-probed.
