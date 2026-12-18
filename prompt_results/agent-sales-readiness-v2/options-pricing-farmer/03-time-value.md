# Stage 3 — Time value

Question: does `optionTimeValueCents` use a real square-root-of-time factor from days to expiry?

## What the docs say

- `lat.md/enterprise-economics.md` (Options and negotiation): option value splits into `optionIntrinsicValueCents` and `optionTimeValueCents`; `shouldExerciseOption` decides exercise and `settleOptionPosition` closes the position.

## What the code does

`src/farmbench/engine/options.ts#optionTimeValueCents(position, yearIndex, day, volatilityPct = 20)`:

```
totalDays = max(1, (expiresYearIndex - openedYearIndex) * 365 + (expiresDay - openedDay))
remaining = max(0, (expiresYearIndex - yearIndex) * 365 + (expiresDay - day))
timeShare = sqrt(remaining / totalDays)
return round(premiumCentsPerUnit * quantity * timeShare * (volatilityPct / 100) * sign)
```

`sign` is +1 for long and −1 for short. The factor is a genuine square root of remaining fraction of the term, so time value decays to zero exactly at expiry and is monotone in days remaining. `lat.md`'s 365-day calendar (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`) makes the 365 arithmetic exact.

## Probe (function-probed, bun, no simulation)

Position: long call, `premiumCentsPerUnit` 52, quantity 10, opened day 1, expires day 365. At day 275 (90 of 364 days remaining):

- `optionTimeValueCents` = `52` (`52 × 10 × sqrt(90/364) × 0.2`).
- `optionMarkValueCents` at underlying 550 = `552` (intrinsic 500 + time 52).

## Assessment

- **Pass**: the sqrt-of-time factor is real and comes from days to expiry, not a flat constant.
- **Gap (F13)**: the time-value base is the position's paid `premiumCentsPerUnit`, which already includes intrinsic. An ITM option therefore decays time value off its intrinsic as well. The *quote* path instead uses `catalogFloor` as the base (`quoteOptionPremiumCents` calls `optionTimeValueCents` with `premiumCentsPerUnit: catalogFloor, quantity: 1`), so quote-time and mark-time time value use two different bases.
- **Gap**: volatility is fixed at 20% on the mark path (`optionMarkValueCents` passes no volatility) and is never caller-selectable on the open path (`volatilityPct` is echoed), so time value is deterministic but not calibrated to the contract or market. `src/farmbench/validity/calibration-bands-late.ts#LATE_CALIBRATION_BANDS` calibrates only premium % and margin %, not time value.
