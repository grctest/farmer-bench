# Stage 6 — Caller-price rejection

Question: is a caller-supplied limit or base price rejected in favour of the
engine quote?

Design references: [[tools#Agent tools#Tool contracts and perception]],
[[tool-domains#Tool domains#Ignored argument policy]],
[[crops#Engine-authoritative settlement]].

## What works

- The limit price never becomes the settlement price. `place_limit_order`
  stores `priceCents` as `amountCents` (the crossing threshold,
  `markets.ts`, line 413); `settleLimitOrdersNight` prices through
  `spotQuoteForLot` and calls `sellSpotLot` with `priceIsStateDerived = true`
  (`market-system.ts`, lines 1734–1738 and 1785–1800). `sellSpotLot` keeps the
  canonical quote for sample-grade lots and for any non-state-derived price
  (`src/farmbench/engine/markets.ts`, lines 1014–1039).
- `sell_spot` rejects caller price marks with `INVALID_SALE` /
  `CALLER_PRICING_IGNORED` and echoes the offending keys
  (`src/farmbench/tools/registry/markets-tool-sell-spot.ts`, lines 102–107 and
  249–261).
- `sign_marketing_contract` rejects `price`/`priceCents` with
  `VALIDATION_ERROR` ("prices are engine-set")
  (`src/farmbench/tools/registry/markets.ts`, lines 504–522).
- The provider schema filters caller price aliases out of generated schemas
  except where a handler genuinely reads them:
  `REJECTED_PRICE_ARG_KEYS` and `PRICE_ARGS_USED_BY_TOOL`
  (`input-schema-fallbacks.ts`, lines 752–793), applied by
  `fallbackArgKeysFor` (lines 1399–1420).
- `tests/unit/anti-mint.test.ts` (lines 122–132) places limit orders at a low
  and a high limit and asserts no caller-price mint.

## What is broken or missing for an AI agent

1. **Undeclared price aliases are silently ignored on `place_limit_order`
   (Low, F17).** The handler reads only `priceCents` (`markets.ts`, line 413).
   A caller that sends `price_cents` or `price` passes the broad dispatch
   validation (not closed for generated tools,
   `src/farmbench/tools/registry.ts#validationSchemaFor`, lines 260–279) but
   is neither honoured nor echoed: `unsupportedToolArgs`
   (`src/farmbench/runner/tool-validation.ts`, lines 134–160) skips any key
   that is not declared in the provider schema (line 151). The order is then
   recorded with limit 0 and can only expire.
2. **The threshold-vs-settlement distinction is not labelled in the result.**
   The tool data carries `fillSimulated: false` and `cashEffectCents: 0`
   (good) but not the fact that `amountCents` will be compared against a
   grade/standing-adjusted quote that may be below the displayed market price
   (F04); an agent can reasonably believe a limit at the market price will
   fill.

## How to fix

- In `place_limit_order`, echo any supplied keys from
  `IGNORED_SALE_PRICE_ARGS` other than `priceCents` in `ignoredArgs`, or
  reject them like `sell_spot` does.
- Return the current lot quote (or `engineQuoteCents` from
  `spotQuoteForLot`) in the placement result so the threshold is compared
  against the same number the Night fill will use.
