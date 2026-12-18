# Same-window flip and the zero-profit margin

## Intent

`lat.md/design-decisions.md#Gameability resistance`: the zero-profit margin
rule removes free wins; `MARGIN_RULE_MAX_PROFIT_CENTS` is zero and no bot may
print positive expected profit.

## Current implementation

- `src/farmbench/validity/exploits.ts#MARGIN_RULE_MAX_PROFIT_CENTS` is 0, and
  every bot's `marginHeld` is `profit <= 0` (`exploits.ts:53`, `76`, `98`,
  `348`, `1014`). This is the policy check, not an engine clamp.
- The engine makes the rule economically true through frictions:
  - `src/farmbench/engine/transaction-friction.ts#roundTripNetCents`
    (`transaction-friction.ts:243-278`) charges the bid/ask spread, both-way
    fees and both-way slippage.
  - `#machineFlipNetCents` (`145-162`) combines dealer margin, sales tax, wear,
    aging and a resale haircut; its own comment says the result is expected to
    be negative for any realistic flip.
  - `#openedInputResaleCents` (`64-83`) pays at most 92% of retail on an
    immediate resale.
  - `#spotSaleFrictionCents` (`307-332`) charges spread + 20 bps fee + 5 bps
    slippage on spot proceeds, applied by `sell_spot`
    (`tools/registry/markets-tool-sell-spot.ts:793-825`).
- A caller-supplied sale price is not ignored silently: `sell_spot` detects
  `IGNORED_SALE_PRICE_ARGS` and rejects with `INVALID_SALE`
  (`rejectionCode: 'CALLER_PRICING_IGNORED'`, `ignoredArgs`, field and reason)
  before any quote or posting (`markets-tool-sell-spot.ts:102-107`, `249-261`).
  The schema generator also filters those keys
  (`src/farmbench/tools/input-schema-fallbacks.ts:753`).

## Runtime probe

Pure helpers, no run:

| Call | Result |
| --- | --- |
| `roundTripNetCents(q=1000, ask=500, bid=495, fee=20bps, slip=5bps)` | `-7488` |
| `roundTripNetCents(q=1000, ask=500, bid=500, ...)` | `-2500` |
| `roundTripNetCents(q=1000, ask=495, bid=500, ...)` | `+2512` |

`runtime-probed`. The first two are the real-market cases (ask at or above
bid) and are strictly negative. The third is an inverted/crossed quote: the
helper does not clamp the result and `bidAskSpreadCents` reports zero spread for
a crossed market (`transaction-friction.ts:11-16`), so an invalid book can show
a "profit". The exploit probes use normal 500/495 quotes.

A `settledLotPriceCents` call with extra caller fields `priceCents` and
`salePriceCents` set to 999,999 returned the market-derived
`priceCentsPerUnit: 500` (`runtime-probed`) - the input type
(`market-sale-paths.ts:408-451`) has no caller-price field, so extra properties
are ignored by construction.

## Assessment

- Zero-profit margin removes same-window free gain: **holds** for valid books
  (frictions are strictly positive, spread non-negative).
- Caller price cannot set the sale price: **holds** (rejected by `sell_spot`,
  ignored by the pricing helper).
- Crossed quotes cannot produce a phantom gain: **does not hold** at the helper
  level - see F4.
