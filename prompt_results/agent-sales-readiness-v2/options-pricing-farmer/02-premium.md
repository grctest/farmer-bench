# Stage 2 — Premium

**Question:** does `optionPremiumCentsPerUnit` compute intrinsic plus time value,
or just a flat catalog premium?

## What the source shows

- `src/farmbench/engine/options.ts#optionPremiumCentsPerUnit` has two modes. With
  only `(contract, strike)` it returns
  `max(1, round(optionCatalogPremiumCentsPerUnit(...) * standingPriceFactor))` —
  the flat catalog percentage.
- With `underlyingPriceCents` and `daysRemaining` supplied it delegates to
  `#quoteOptionPremiumCents`, which computes intrinsic at the live close plus
  `optionTimeValueCents`, takes `max(catalogFloor, round(intrinsic + time))` and
  applies the standing factor. Caller marks never enter; the underlying price
  must come from market state.
- `#openOptionPosition` calls the six-argument form with the engine close and
  days remaining, so the live `open_option` path prices intrinsic + time.

## Verdict

**Named suspect partly resolved.** The live path is intrinsic + time, not flat;
the flat catalog number survives only as the documented two-argument fallback.
Low residual risk: a caller could invoke the short form and believe it is a
quote.

## Evidence

Source-verified: `engine/options.ts#optionPremiumCentsPerUnit`,
`#quoteOptionPremiumCents`, `#openOptionPosition`.
