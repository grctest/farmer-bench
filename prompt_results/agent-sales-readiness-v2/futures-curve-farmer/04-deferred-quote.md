# Stage 4 - Deferred quote

**Stage question:** does `futuresQuoteCents` give a deferred contract a
different quote from the near contract?

## Evidence (source-verified)

`src/farmbench/engine/markets.ts#futuresQuoteCents`:

```
daysToExpiry = max(0, (deliveryYear - asOfYear) * 365 + deliveryDay - asOfDay)
quote        = round(spot * expirySeason/currentSeason * (1 + 0.00006 * daysToExpiry))
```

- `deliveryYear` promotes to `asOfYear + 1` when the delivery day is behind the
  as-of day and no explicit later year is supplied (lines 711-714).
- `seasonalMarketFactor` gives a pre-harvest pulse (+4%) and a harvest discount
  (-10%) per crop profile, so the seasonal ratio is not flat.
- Carry is `FUTURES_CARRY_BPS_PER_DAY` = 0.6 bps/day (`lat.md/events-markets.md`
  documents the same number).
- The quote is bushel-only: `bushelOnlyCropBlock` returns 0 for flower crops.

Near vs deferred: for `deliveryDay === asOfDay` the quote is exactly `spot`
(seasonal ratio 1, carry 0). For any later day the quote differs by the
seasonal ratio times the carry. Worked example from the published constants
(corn, `spot = 500`, as-of day 1): the seasonal factor rises from ~1.000 at day
1 to ~1.021 at day 100, and carry over 99 days is ~0.59%, so a day-100 contract
quotes ~514c versus 500c spot - a strictly different deferred price. At expiry
the mark returns the spot close, so the deferred premium decays to zero.

`src/farmbench/engine/markets.ts#futuresMarkPriceCents` uses the same formula
for a stored position (and returns spot once `remaining <= 0`), which is why a
same-instant round trip is flat and why the carry is delivered over the hold.

## What works

- The curve is genuinely expiry-specific and deterministic; no RNG, no caller
  price. A deferred quote differs from near whenever carry or seasonality is
  non-zero.
- `get_futures_curve` exposes arbitrary `deliveryDays`, and `buy_futures`
  stores the day it priced.

## What is broken or missing

- **FC-06:** curve rows do not say which contract year they priced, so the
  internal next-year promotion is invisible.
- **FC-10:** the carry slope (0.6 bps/day) is an unregistered code literal with
  no calibration band or source row, unlike the HTA fee band.
- **FC-12:** no committed artifact holds a position across days to show the
  convergence actually realized.
- Invalid `deliveryDays` entries are silently filtered rather than rejected,
  so a typo narrows the board without an error.

## Fixes

1. Publish the delivery year and days-to-expiry per row (FC-06).
2. Register the carry constant or document it as an explicit model assumption
   (FC-10).
3. Add a held-carry seed-1 artifact (FC-12).
4. Reject invalid `deliveryDays` with `VALIDATION_ERROR` instead of dropping
   them.
