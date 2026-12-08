# Stage 7 — Profit

Does a fixed-seed 365-day year reward shearing and hygiene and punish fly/lameness
through health and condition loss, or is it cosmetic?

## What works

- Fly and lameness penalties reduce health and add mortality, which reaches profit through condition, yield and head loss. Shearing gives real heat and fly relief within its window, so timing it before the hot months pays.
- Footbaths clear the wet-month penalty for the interval, so they are priced and useful.

## What is broken or missing

- Hygiene spend has no fly/lameness payoff, so that part of the strategy is profit-neutral or negative. The footbath's side effect of materialising a programme can turn a helpful action into a net penalty for a previously unmanaged herd.
- The dead `SHEAR_HEAT_RECOVERY_SHARE` is a duplicate authority: the live sheep recovery share is 0.5 in `SPECIES_HEAT_RECOVERY_SHARE` (`livestock-ration.ts:983-991`), so today's payoff matches the published number, but the two constants can drift and an agent reading only the shearing constant cannot see which one governs.

## How to fix

Close F-H1, F-H2 and F-M1, then re-baseline a fixed-seed reference year to confirm a husbandry-managed herd out-earns an unmanaged one. See findings and fixes.
