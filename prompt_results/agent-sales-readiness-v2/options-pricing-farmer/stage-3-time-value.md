# Stage 3 — Time value

WORKS: a real sqrt-of-days-to-expiry factor from persisted dates..

## What works

- `optionTimeValueCents` computes `premium × quantity × sqrt(remaining/total) × volatility/100`, signed for short positions (`options.ts:282-315`); `quoteOptionPremiumCents` reuses it on a unit long position (`:91-106`).
- Default volatility 20%; total/remaining days derive from opened/expires year/day (`:297-305`).

## What is broken or missing for an AI agent

- `quoteOptionPremiumCents` reconstructs a synthetic openedDay=1/expiresDay=365 and passes `max(1, 365 - daysRemaining)` as the current day (`options.ts:93-105`), so its time factor is approximate for contracts whose real window is not 365 days.
- No volatility surface is catalog-sourced; 20% is a literal.

## How to fix

- Compute time value from the position’s real opened/expiry dates and register volatility as a provisional catalog constant.

## Evidence

- Source-verified: `options.ts:91-106,282-315`.
- Runtime-probed: unit time value 2 at 90 days remaining vs 4 at 200 days remaining (25c premium, 20% vol).

Lens: Flat catalog premium versus intrinsic plus square-root time value, marks and short-option margin calls.

Persona: Seed-1 agent opening options, checking intrinsic plus time value, watching nightly marks and answering a short-option margin call.
