# 04 — Deferred quote

**Question:** does `futuresQuoteCents` give a deferred contract a different quote
from the near contract?

**Verdict:** **Working.** The quote is `spot × (expirySeason / currentSeason) ×
(1 + carry)`, so near and deferred days differ, the same-instant round trip is
flat, and a deferred quote equals spot on its expiry day.

## Design intent

`lat.md/events-markets.md#Contracts and futures` — deferred quotes accrue
`FUTURES_CARRY_BPS_PER_DAY` of 0.6 bps per day; the nightly mark uses the same
term-structure quote as entry, so a same-instant round trip is flat and the quote
equals spot on the expiry day. `FUTURES_CONVERGENCE_DAYS` remains only as a
published compatibility constant.

## Source trace

`src/farmbench/engine/markets.ts#futuresQuoteCents`:

1. validates `deliveryDay` 1..365 and the bushel-only crop gate,
2. reads `spot = marketPrice(market, crop)`,
3. computes `daysToExpiry = max(0, (deliveryYear - asOfYearIndex) * 365 +
   deliveryDay - asOfDay)`,
4. `carry = (FUTURES_CARRY_BPS_PER_DAY / 10_000) * daysToExpiry`,
5. returns `max(1, round(spot * (expirySeason / max(0.01, currentSeason)) *
   (1 + carry)))`.

`futuresMarkPriceCents` calls the same helper with the stored expiry and returns
`spot` when `remaining <= 0`, which is what makes expiry-day marks equal the
engine close.

## Runtime evidence (seed 1, day 1)

From `probes/probe-futures-curve.seed1.ts`:

- `CURVE_DEFAULT` (spot 460):
  - d30 = 461, d60 = 464, d90 = 470, d120 = 477, d180 = 458, d270 = 447.
  - Near vs deferred differs at every row. The curve is not monotonic because
    the seasonal factor (pre-harvest premium at day 150, harvest discount at day
    225) dominates the 0.6 bps/day carry past ~d120 — a genuine term structure,
    not a flat carry add-on.
- `BUY_DEFERRED` — buying `deliveryDay: 180` settled at the curve's 458, not the
  460 spot.
- `SAME_INSTANT_ROUND_TRIP` — opening at 458 and closing immediately returned
  `exitPriceCents: 458`, `pnlCents: 0`, with only the 229c exchange fee moving
  cash (182,971c cash return = 183,200 margin − 229 fee).
- `CURVE_AT_DAY_300` (`probes/probe-futures-curve-yearwrap.seed1.ts`) — a d30
  quote read on day 300 is 468 and buying it stores `expiryYearIndex: 1`, so a
  day behind today is priced as next year's contract as documented.

## What works

- Near and deferred quotes differ; the engine quote is the same authority used
  for entry, nightly mark and close.
- Round trips at the same instant are flat; no blend gap can mint value.
- The expiry year wraps correctly at the crop-year boundary.

## What is broken or missing

- Each `get_futures_curve` row is only `{crop, deliveryDay, quoteCents}`. When a
  day behind the current day resolves to next year's contract, the row gives the
  agent no year and no `daysToExpiry`, so a quote of 468 on day 300 looks like a
  same-year contract unless the agent reasons from the calendar.
- The curve exposes neither the seasonal factor nor the carry component, so the
  agent can see the price but not how much is carry vs seasonality. That is a
  transparency gap, not a mis-pricing.

## Fixes

- Add `deliveryYearIndex`, `daysToExpiry`, `carryCentsPerBu` and (optionally)
  `seasonalRatio` to each `get_futures_curve` row in
  `src/farmbench/tools/registry/quotes.ts#getFuturesCurve`.
- Regression test: on day 300, `get_futures_curve` row for d30 reports
  `deliveryYearIndex: 1` and its `quoteCents` equals
  `buy_futures {deliveryDay: 30}.entryPriceCents`.

