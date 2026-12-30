# 7. Caller-price rejection

**Question:** does a forged caller-supplied price get rejected in favour of the engine-derived quote?

## Verdict

**Works at both layers.** The tool rejects any caller pricing key before mutation, and the engine's `sellSpotLot` refuses to settle a caller price unless the engine itself marked it state-derived.

## Source trace

- Alias list: `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` (line 221) covers `priceCents`, `price`, `priceCentsPerUnit`, `salePriceCents`, `valueCents`, `premiumCents`, `markCents` and variants.
- Tool gate: `markets-tool-sell-spot.ts:98` (`attemptedSpotPriceArgs`) and `:244-254` return `code: 'INVALID_SALE'`, `rejectionCode: 'CALLER_PRICING_IGNORED'`, `ignoredArgs`, `field`, and `reason: 'spot price is engine-controlled'` before quantity, quote or ledger work.
- Engine gate: `sellSpotLot` (`markets.ts:951`) computes `settlementPriceCents = (effectiveGradeForLot(lot) === 'sample' || !priceIsStateDerived) ? authoritativePriceCents : priceCentsPerUnit;` (around lines 1040-1046). `sell_spot` passes `priceIsStateDerived = true` only after it has derived the price from state; a direct engine call defaults to `false`.
- Anti-mint tests also cover this: `tests/unit/anti-mint.test.ts` ("caller prices never change cash across sale and value paths").

## Fixed-seed dispatcher probe (`probes/probe-spot-sale.ts`, `--seed 1`)

```json
{
  "seed": "1",
  "clock": { "day": 1, "phase": "evening", "yearIndex": 0 },
  "engineQuoteCents": 460,
  "callerPriceRejection": {
    "code": "INVALID_SALE",
    "status": "rejected",
    "rejectedPriceArgs": ["priceCents"],
    "cashUnchanged": true
  },
  "settledSale": {
    "code": "OK", "priceCentsPerUnit": 460, "effectivePriceCentsPerUnit": 460,
    "grossRevenueCents": 46000, "revenueCents": 46000,
    "frictionCents": 115, "cashDeltaCents": 45885,
    "buyerStandingBefore": 50, "buyerStandingAfter": 51
  },
  "engineDirectCallerPrice": {
    "callerPriceCents": 999999, "settledRevenueCents": 46000,
    "settledGrossCents": 46000,
    "note": "caller price ignored because priceIsStateDerived defaults to false"
  }
}
```

Both a forged `sell_spot({ priceCents: 999_999 })` and a direct `sellSpotLot(..., 999_999)` settle at the 460c engine quote, with identical cash.

## Caveat

`src/farmbench/tools/input-schema-fallbacks.json` still advertises `priceCents` for `sell_spot` (the generated fallback lists `"sell_spot": [... "priceCents" ...]`). This is the intended rejection path, but the published schema invites the argument. It is harmless because the handler fails closed before mutation; recommend noting it in the tool description (tool description already says "engine-controlled elevator spot quote" but not explicitly "price args are rejected").

## Evidence class

`runtime-probed` (`probes/probe-spot-sale.ts`, seed 1) + `source-verified` (tool gate, engine gate, anti-mint tests).
