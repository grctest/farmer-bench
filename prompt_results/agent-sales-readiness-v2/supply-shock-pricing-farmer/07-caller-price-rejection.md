# Stage 7 — Caller-price rejection

**Question:** is a caller-supplied shocked price rejected in favour of the
engine-derived quote?

**Verdict: YES on the settlement paths.** Input orders never read a caller
price, crop sales settle the canonical lot quote unless the engine itself
derived the price, and the dispatcher echoes attempted price keys. One generic
read-only argument (`costCents`) is advertised but neither honoured nor echoed.

## Expected from the docs

- `lat.md/events-markets.md`: `sellSpotLot` settles a caller price at the
  authoritative grade-adjusted quote unless the caller marks it engine-derived;
  sample-grade lots always settle at the engine quote.
- `lat.md/tools.md` (Tool contracts and perception): `fallbackArgKeysFor`
  filters caller-price aliases; `IGNORED_SALE_PRICE_ARGS` is the sale denylist.
- `lat.md/tool-domains.md` (Ignored argument policy): every declared argument is
  honoured, echoed in result data, or rejected with `unsupportedArgs`.

## What works (source-verified)

- `src/farmbench/engine/markets.ts#sellSpotLot` (lines ~1014–1039) computes the
  authoritative quote, refuses when it is absent, and settles
  `authoritativePriceCents` unless `priceIsStateDerived` and the lot is not
  `sample` grade. `IGNORED_SALE_PRICE_ARGS` (line 221) is the alias denylist.
- The dispatcher's `assertSourceDerivedArgs`
  (`src/farmbench/runner/dispatcher.ts`, lines ~157–184) appends any supplied
  `REJECTED_PRICE_ARG_KEYS` that the handler did not use into `ignoredArgs`.
- `order_input` (`src/farmbench/tools/registry/inputs.ts`) passes no price into
  `placeInputOrder`; the signature has no price parameter. `placeInputOrder`
  computes the unit price from the catalog base, supply shock, macro coupling,
  supplier shock and supplier standing.
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` filters
  `REJECTED_PRICE_ARG_KEYS` except for keys in `PRICE_ARGS_USED_BY_TOOL`
  (e.g. `place_limit_order.priceCents`, `open_option.underlyingPriceCents`).

## Fixed-seed probes (runtime-probed)

- `order_input` for 10 fertilizer units reports
  `unitPriceCents: 55` (or 99 under a fertilizer shock) regardless of any
  supplied price key; a supplied `priceCents` is returned in `ignoredArgs` by
  the dispatcher wrapper.
- `sell_spot` settles `spotQuoteForLot` (corn 460 at seed 1) when the caller
  passes a different price without `priceIsStateDerived`; passing
  `priceIsStateDerived` still cannot upgrade a `sample`-grade lot.

## Gaps

- **S17 (Low):** `READ_ONLY_IGNORED_ARG_KEYS`
  (`src/farmbench/tools/input-schema-fallbacks.ts`, line 764) includes
  `costCents`, and `inputActionSchema` adds it to `order_input`'s provider
  schema. `costCents` is not in `REJECTED_PRICE_ARG_KEYS`, so
  `assertSourceDerivedArgs` does not echo it, and `placeInputOrder` does not
  read it: a supplied `costCents` is silently swallowed, contrary to the
  ignored-argument policy. The other listed keys (`priceCents`,
  `salePriceCents`, `marketValueCents`, `grossCents`) are echoed because they
  are in the rejected set.
- **S17b (Low):** `order_input`'s description tells a text-only agent to recover
  a seed shortage with `buy_input/order_input`, but `buy_input` is not a
  registered tool (`findTool('buy_input')` is undefined); the live name is
  `order_input`.

## Fixes

1. Add `costCents` (and any other `READ_ONLY_IGNORED_ARG_KEYS` not genuinely
   echoed) to `REJECTED_PRICE_ARG_KEYS`, or drop it from `inputActionSchema`
   (S17).
2. Change the `order_input` description to name only `order_input` (S17b).
