# Stage 6 — Caller price

The lens asks whether a caller-supplied price can mint cash in place of the engine quote. It cannot: both finished-good tools collect price-like argument names only to report them as ignored, and the actual settlement call receives the engine quote alone. This was verified in source and at runtime with a deliberately absurd caller price.

## What works

- `FINISHED_GOOD_PRICE_ARGS` (`src/farmbench/tools/registry/markets.ts:81-88`) enumerates the ignored keys: `price`, `priceCents`, `price_cents`, `priceCentsPerKg`, `pricePerKg`, `unitPriceCents`. `sell_product` filters input keys against that set and returns `ignoredArgs` in its data (`markets.ts:1063-1075`); `sell_direct` does the same (`market-channels.ts:339-341,628`).
- The price is never forwarded: `sellFinishedGoodLot` is invoked with only `(state, product, quantity, memo)` (`markets.ts:1054-1059`), computes `priceCentsPerKg = finishedGoodPriceCentsPerKg(product)` itself (`:109`), and passes that value to `sellSpotLot` (`:126-136`). `sell_direct` derives `basePrice` from `finishedPrice ?? market/catalog price` (`market-channels.ts:495-501`) and then applies documented channel premium/standing/certification terms (`:518-538`).
- On the generic settlement path, `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:109-179`) treats lot book value/grade as authoritative and applies a floor at the grade-adjusted market quote (`:139-178`), specifically so no caller mark can mint money.
- Regression coverage: `tests/unit/tools/wave-a-value-added.test.ts:141-176` passes `priceCents: 1_000_000_000` and `priceCentsPerKg: 1_000_000_000` to `sell_direct`, asserts `ignoredArgs` contains both, asserts `priceCentsPerUnit` equals `finishedGoodPriceCentsPerKg('processed_cheese')`, and asserts revenue is far below the injected mark; `:203-229` repeats for `sell_product`.
- Seed-1 probe: `sell_product {product:'processed_cheese', quantity:5, priceCents:1, priceCentsPerKg:1}` returned `priceCentsPerKg:8500`, `revenueCents:42500`, `ignoredArgs:['priceCents','priceCentsPerKg']`, and cash rose by exactly 42,500c.

## What is broken or missing for an AI agent

- The caller-price defence is sound but **observable only after the call**: an agent must call a mutation to learn which arguments were ignored. A read-only quote on the status tool already exists (`salePriceCentsPerKg` at `registry/value-added-processing.ts:83-90`); publishing the enforced price in the tool description or a preflight read would make this cheaper, but it is not a functional defect.
- `settledLotPriceCents` receives no grade for finished goods (`market-channels.ts:526`), so channel pricing falls back to the default grade's adjustment. With the current 'US No. 1' default this is neutral, and the probe/test suite confirms the quote is paid; it is only a concern if a finished-good grade later carries a discount/premium.
- Because `sell_direct` applies a channel premium on top of the quote (`:518-522`), a naive agent can read the resulting `priceCentsPerUnit` as if it were the register price. This is expected by [[lat.md/marketing-channels#Direct channels]], not a caller-price breach.

## How to fix

1. No change required for the anti-mint behaviour. Add a unit assertion that a caller-supplied `price` (the bare key in `FINISHED_GOOD_PRICE_ARGS`) is also ignored on both tools, closing the one alias not exercised by the existing regression.
2. Echo `enforcedPriceCentsPerKg` alongside `ignoredArgs` in both sale results so an agent can reconcile the cash movement without re-reading status (optional usability improvement).

## Evidence

Source-verified: `src/farmbench/tools/registry/markets.ts:81-88,1054-1075,109,126-136`; `src/farmbench/tools/registry/market-channels.ts:339-341,495-538,628`; `src/farmbench/engine/market-sale-paths.ts:109-179`; `tests/unit/tools/wave-a-value-added.test.ts:141-176,203-229`. `--seed 1` probe: caller marks of 1c ignored, 8,500c/kg enforced, +42,500c cash. Probe availability caveat: see F-10.
