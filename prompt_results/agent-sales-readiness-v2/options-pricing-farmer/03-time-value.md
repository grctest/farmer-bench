# Stage 3 — Time value

**Question:** does `optionTimeValueCents` use a real square-root-of-time factor
from days to expiry?

## What the source shows

`src/farmbench/engine/options.ts#optionTimeValueCents`:

- `totalDays = max(1, expiry − opened)` in absolute day terms,
- `remaining = max(0, expiry − current)`,
- `timeShare = sqrt(remaining / totalDays)`,
- returns `round(premium * quantity * timeShare * (volatilityPct/100) * sign)`,
  with `sign` +1 for long and −1 for short and default volatility 20%.

So time value decays on a square-root curve to zero at expiry, and a short
position carries the negative of the same value. `optionMarkValueCents` combines
it with intrinsic, and `quoteOptionPremiumCents` reuses it on a synthetic
long position spanning the year.

## Verdict

**Works.** Real sqrt-of-time decay, signed by side, no caller volatility on the
tool path (`volatilityPct` is echoed as ignored by `open_option`).

## Evidence

Source-verified: `engine/options.ts#optionTimeValueCents`,
`#optionMarkValueCents`, `#quoteOptionPremiumCents`.
