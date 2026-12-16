# Stage 4 — Deferred quote

**Question:** does `futuresQuoteCents` give a deferred contract a different quote
from the near contract?

## What the source shows

`src/farmbench/engine/markets.ts#futuresQuoteCents`:

- rejects a delivery day outside 1..365 and returns 0 for ornamental crops,
- resolves the year (a day behind the as-of day means next year),
- `daysToExpiry = max(0, (deliveryYear - asOfYear) * 365 + deliveryDay - asOfDay)`,
- `expirySeason`/`currentSeason` are `seasonalMarketFactor` at the delivery and
  current days,
- `carry = (FUTURES_CARRY_BPS_PER_DAY / 10_000) * daysToExpiry` (0.6 bps/day),
- returns `max(1, round(spot * (expirySeason / max(0.01, currentSeason)) * (1 + carry)))`.

So a deferred contract differs through both the seasonal ratio and the carry;
on the expiry day (`daysToExpiry = 0`, same day) the quote equals spot.

## Verdict

**Works.** The curve is genuine, not a spot stand-in. One nuance: the seasonal
ratio can dominate the carry (a harvest-day expiry is discounted ~10%), so the
curve is not a pure carry curve; the agent must read the quoted rows.

## Evidence

Source-verified: `engine/markets.ts#futuresQuoteCents`,
`#seasonalMarketFactor`, `#FUTURES_CARRY_BPS_PER_DAY`.
