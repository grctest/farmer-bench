# Stage 6 — Settlement

**Verdict: LIVE mechanics, no example-year consequence.**

## Design intent

`lat.md/crops.md#Yield and harvest` expects field-specific losses to flow into bushels/revenue/claims.

## Traced caller chain

stand damage → lot quantity/value → cash/NAV.

## What works (evidence)

- [source-verified] Damage settles through stage-weighted yield factors when hail is active.

## What is broken or missing for an AI agent (evidence)

- [runtime-probed] No hail on seed "1"; no harvest-report hail breakdown.

## How to fix

- After arming, assert a seeded inside-vs-outside field NAV spread and publish the hail breakdown.
