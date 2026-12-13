# Stage 6 - Caller price

Is a caller-supplied price rejected in favour of the engine-published price?

## What works

- `FINISHED_GOOD_PRICE_ARGS` (`src/farmbench/tools/registry/markets.ts:142-150`)
  lists `price`, `priceCents`, `price_cents`, `priceCentsPerKg`, `pricePerKg`,
  `unitPriceCents`.
- The finished-good branch of `sell_product` echoes every supplied price-like
  key (plus `IGNORED_SALE_PRICE_ARGS` and `grade`) as `ignoredArgs`
  (`markets.ts:941-948`), and the price used is `finishedGoodPriceCentsPerKg`
  (`markets.ts:171`).
- `sell_direct` also lists finished-good and generic price args as ignored
  (`src/farmbench/tools/registry/market-channels.ts:919-929`) and echoes them
  (`:1369`).
- `sellSpotLot` is called with the engine price and `priceIsStateDerived=true`
  plus an authoritative reference (`markets.ts:247-260`).

## What is broken or missing

- **Schema acceptance is inconsistent.** `sell_direct`'s fallback schema does
  not declare price fields but the handler tolerates them; `sell_product`'s
  schema accepts them only through extra args. Whether a caller price reaches
  the handler depends on schema validation, not a documented contract.
- **`grade` is ignored for non-flower finished goods** (`markets.ts:196-205`)
  but not echoed as ignored in `sell_direct` if it was consumed by the lot grade
  path; the `ignoredArgs` list can under-report what was dropped.
- **No test-visible assertion in this audit** that a caller price is echoed
  (source-only, no probe).

## How to fix

1. Declare the price-like args explicitly in both schemas so the ignored-echo
   path is guaranteed.
2. Always include `grade` in `ignoredArgs` when it is not used.
3. Add a seeded regression asserting `ignoredArgs` contains every supplied
   price key and that cash equals `enginePrice * quantity`.
