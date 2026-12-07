# Stage 7 — Profit

Does a fixed-seed 365-day year make swath placement consequential so field
location changes the bottom line, or is hail cosmetic?

## What works

- Hail is a real catalogued event with a seeded swath and a real yield-quality
  effect, so it can move NAV across seeds.
- Per-field multipliers exist in the data model, so the *potential* for a
  location-dependent edge is present.

## What is broken or missing for an AI agent

- **Location barely changes the bottom line** while the 0.3 floor applies;
  every field is damaged in a hail year, so diversification across fields does
  not pay as the persona expects.
- **The edge can be bought for free**: `set_field_microclimate` zeroes hail risk
  at no cost, so the profit-maximising move is a free exploit rather than a
  timing or placement skill.
- **Damage is under-calibrated**, so hail is too easy to survive relative to
  the published 0.4-1 stage loss.
- **No attribution** means a fixed-seed comparison cannot tell whether swath
  awareness helped.

## Fix

1. Remove the background floor and price microclimate changes (Stages 3–4).
2. Calibrate `hailDamageFactor` to the published band.
3. Add per-event loss attribution so a dome/hail-vs-none counterfactual is
   readable.

## Verdict

Hail-swath readiness is **spatially real but economically flat**: the geometry
exists, yet a free risk-zeroing tool and a background damage floor mean field
location does not reliably drive profit. It is closer to a seeded nuisance than
a spatial decision worth planning around.
