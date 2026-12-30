# 07 — No-mint invariant

**Stage question:** compare cash, receivables, inventory and NAV; is there any
transition where cash appears without a matching asset leaving?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed` (`run/probe-anti-mint-loop.ts`, `--seed 1`)

## The invariant, as exercised

Seed-1 clean sale of 2,500 bu of a 10,000 bu corn lot at a 460 c/bu engine
quote, 15.5% moisture, booked at 460,000 c / lot value 4,600,000 c:

| Quantity | Before | After | Delta |
|---|---|---|---|
| cash (`finance.cashCents`) | 10,000,000 | 11,131,898 | **+1,131,898** |
| corn lot quantity | 10,000 bu | 7,500 bu | **−2,500 bu** |
| inventory book value (corn) | 4,600,000 c | 3,450,000 c | **−1,150,000 c** |
| NAV total (`computeNav(state).total`) | 26,736,976 | 26,718,874 | **−18,102 c** |

Where `cashDelta` comes from (`ENGINE_QUOTE_SALE`):

- `grossRevenueCents = round(paidQuantity × effectivePrice) = 1,142,238`
  (`paidQuantity = 2483.125` after 0.675% scale shrink; `effectivePrice = 460`)
- `revenueCents = gross − dryingFeeCents = 1,142,238 − 7,500 = 1,134,738`
- `frictionCents = 2,840` (20 bps fee 2,269 + 5 bps slippage 571 + spread 0)
- `netRevenueCents = revenue − friction = 1,131,898`
- **`cashDelta = 1,131,898`**, exactly `netRevenueCents`

The −18,102 c NAV delta reconciles exactly:
`cashDelta − bookValueLeaving = 1,131,898 − 1,150,000 = −18,102`. The crop
sale also posted a credit to `crop_sales` for the gross sale and the cash debit
inside the same balanced ledger entry (`sellSpotLot`,
`src/farmbench/engine/markets.ts:1080-1120`); `recordBuyerSale` moves only
standing, not cash. There is no receivable leg on a spot sale
(`settlementAccount: 'cash'`); the `receivables` account is only used by
deferred-pay contracts, which are out of scope.

Other anti-mint guards observed on the same path:

- Caller price aliases are rejected (`CALLER_PRICING_IGNORED`) before any
  ledger write.
- `sellSpotLot` clamps a non-state-derived caller price to the canonical quote
  (`SELL_SPOT_LOT_CLAMP`: 9,999 → 460 c/bu, revenue 46,000 not 999,900).
- `settledLotPriceCents` clamps payable to
  `min(lot book, gradeAdjustedMarketPriceCents)` and refuses unpriced crops, so a
  higher caller/standing assertion can never exceed the engine quote.
- Quantity is checked against `lot.quantity − cropShareReserved −
  haulReserved`; a sale beyond available inventory raises rather than paying.

## What is broken

No mint path was found on the spot-sale lens. The only caveat is the accepted
caller aliases (F-03): `unitPriceCents`, `priceCentsPerKg` etc. return `OK`,
but the paid price is still the 460 c/bu engine quote and the cash delta is
identical to the clean sale, so they are not a mint — just an incomplete
rejection contract.

## Bottom line

The no-mint invariant holds for the spot-sale path on seed 1: cash only rises
when a matching bushel quantity leaves inventory, and the amount is exactly the
engine quote × paid quantity minus drying and friction.

