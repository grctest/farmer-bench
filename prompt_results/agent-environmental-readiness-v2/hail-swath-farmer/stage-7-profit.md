# Stage 7 — Profit

## What the agent needs

A fixed-seed 365-day year must make swath placement consequential so field location changes the bottom line.

## What works

- A paired counterfactual is published: `hail-swath-farmer` seed 3, metric `nav`, delta **1,760,000**, `pass:true` (`docs/reference/scripted-year-baseline.json`). [committed-artifact]
- [runtime-probed] swath geometry gives per-field intensity differences when a hail day occurs (seed 1 day 3: f2 0.46 vs f1/f3 0).

## What is broken or missing

- **H-03 (High):** `cropLens('hail-swath-farmer','growing crops yield',160,50,['unhailed','hailed'])` (`lifecycle-drivers-environmental.ts:766-769`) prices an injected 160 vs 50 bu/ac; seeds 1/2/3 all `profitable:false`. [committed-artifact][source-verified]

## How to fix

Real inside-vs-outside swath counterfactual using the arming tool, with an NAV band and a profitable seed.

## Previously reported — now resolved / partial

`hailDamageForField` multiplies regional × swath × multiplier with no floor (`weather.ts:1332-1341`) [S]; `set_field_microclimate` lets the agent set centroids/multipliers (`quotes.ts:949-1041`) [S]; `hailDamagePct` observed and stage-weighted damage settles (`yield.ts:416-435`) [S]; NEW public `arm_disaster_campaign(eventId)` resolves the "no public arming tool" part of H-01 [S]; NEW hail-damage alert with enabling tool [S].

## Renewal (current source)

Stage remains only partially functional: `lifecycle-drivers-environmental.ts:766-769` still uses `cropLens('hail-swath-farmer', ..., 160, 50, ['unhailed','hailed'])`, injecting yield rather than pricing swath placement (F2), and no profitable reference seed is published.
