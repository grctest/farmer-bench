# Caller price

## Scope

Is a caller-supplied price rejected in favour of the engine-published price, and is the rejection reported?

## What works

- `FINISHED_GOOD_PRICE_ARGS` (`src/farmbench/tools/registry/markets.ts:151-159`) lists every price-like key: `price`, `priceCents`, `price_cents`, `priceCentsPerKg`, `pricePerKg`, `unitPriceCents`.
- `sell_product` routes a finished good to `sellFinishedGoodLot`, which computes `priceCentsPerKg` solely from `finishedGoodPriceCentsPerKg(product)` (plus a flower-grade haircut only for flower goods) and never reads a price argument (`markets.ts:185-220`). Success replies expose every supplied price key and `grade` in `ignoredArgs` (`markets.ts:1403-1415`).
- `sell_direct` likewise concatenates `FINISHED_GOOD_PRICE_ARGS`, `IGNORED_SALE_PRICE_ARGS` and `grade` into `ignoredArgs` (`src/farmbench/tools/registry/market-channels.ts:980-1000`) and settles from `finishedGoodPriceCentsPerKg`/`settledLotPriceCents`.
- `process_value_added_batch` also ignores caller grade/price marks and echoes them in `ignoredArgs` (`src/farmbench/tools/registry/value-added-processing.ts:174-190`).

Probe evidence:

- `sell_product` was called with `priceCentsPerKg: 999999`, `priceCents: 999999`, `unitPriceCents: 999999` and `grade: "florist_a"`; it paid `priceCentsPerKg: 8500` and `revenueCents: 93500` (the register calculation), with `ignoredArgs: ["priceCentsPerKg","priceCents","unitPriceCents","grade"]` (`PROBE sell-product-in-date`).
- `sell_direct` was called with `priceCentsPerKg: 1000000` and `priceCents: 1000000`; it paid `9435 c/kg` (register 8,500 × direct premium) and echoed both keys in `ignoredArgs` (`PROBE sell-direct-in-date`).
- `process_value_added_batch` was called with `priceCentsPerKg: 1` and `grade: "florist_a"`; the finished lot was valued from the consumed raw value plus cost, with `ignoredArgs: ["grade","priceCentsPerKg"]` (`PROBE process-batch`).

## What is broken or missing

- **`lotId` is silently ignored on the finished-good `sell_product` path.** The price args are echoed, but `lotId` is outside the `ignoredArgs` filter (`markets.ts:1403-1408`) and `sellFinishedGoodLot` does not use it (`:195-210`). An agent that passes a specific finished lot id to choose which batch to sell is not told the id was dropped.
- **`price` key names not on the list are not echoed.** `FINISHED_GOOD_PRICE_ARGS` is a closed set; a synonymous key not listed (for example `valueCents` on `sell_product`) is neither read nor reported, so an agent could believe an unknown price field had an effect. Extending the ignored-key filter to every unrecognized arg would close this class of confusion.
- **No explicit `priceSource` field in the `sell_product` response.** `sell_direct` returns a `priceCentsPerUnit` and `channelPremiumPct`; `sell_product` returns `priceCentsPerKg` but does not label it as the engine register. The field name and tool description are the only signal.

## Evidence

- Source: `src/farmbench/tools/registry/markets.ts:151-159,185-220,1387-1415`; `src/farmbench/tools/registry/market-channels.ts:980-1000,1253-1330`; `src/farmbench/tools/registry/value-added-processing.ts:174-190`.
- Probe (`--seed 1`): `PROBE process-batch`, `PROBE sell-product-in-date`, `PROBE sell-direct-in-date` in [probes-current/probe-value-added.seed1.out](probes-current/probe-value-added.seed1.out).

## Status

- Evidence class: `source-verified` and `runtime-probed`
- Outcome: **works** — caller prices are rejected and the register price is used; `lotId` handling is the remaining gap.

