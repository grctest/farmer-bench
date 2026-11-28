# Stage 3 — Time value — options-pricing farmer

**Status: WORKS with a synthetic-window caveat.**

## What works
- `optionTimeValueCents` (`engine/options.ts:282-315`) uses `sqrt(remaining / totalDays)` with a sign for long/short and a volatility factor (default 20%). Probe: 90 days remaining on a 365-day window → 2c on a 25c premium unit. (**source-verified** + **runtime-probed**)
- Nightly marks reuse the same helper via `optionMarkValueCents` (`:317-328`) and `optionNightMark` (`:346-366`), so premium decay and marks share a curve. (**source-verified**)
- Design anchor: `lat.md/enterprise-economics.md#Options and negotiation` (sqrt-of-time value). (**source-verified**)

## Broken / missing
- `quoteOptionPremiumCents` (`:93-105`) constructs a synthetic unit position opened day 1 / expiry day 365 and passes `365 − daysRemaining` as the elapsed day, so the premium's time decay can diverge from a real contract whose opened/expiry dates differ from that window. (**source-verified**)

## Fix
- Compute the premium time factor directly from the actual `openedDay`/`expiresDay` (or pass the real contract dates into the helper) so premium and nightly marks use the same denominator.

## Evidence
- `engine/options.ts#optionTimeValueCents`, `#quoteOptionPremiumCents`, `#optionMarkValueCents`, `#optionNightMark`.
