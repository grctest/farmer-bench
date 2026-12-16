# Stage 3 — Stress

Question: does a dry colony lose health and nectar gain through the published stress factor while forage is in dearth?

## What works

- **source-verified** a stressed draw returns `nectarFactor: COLONY_WATER_STRESS_NECTAR_FACTOR` (0.5) and `healthLoss: COLONY_WATER_STRESS_HEALTH_PER_TICK` (0.5), and the colony tick applies the health loss and multiplies honey gain by the nectar factor.
- **source-verified** dearth is recognised from drought severity (`DROUGHT_DEARTH_SEVERITY = 0.6` compared with the state severity at `bees.ts:1287`) and from the bloom multiplier / forage-dearth grace, so water stress and dearth compound.
- **source-verified** the stress factors are exported constants, so the published numbers are the applied ones.

## Gaps

- Health loss and nectar loss apply whenever the reserve is below one litre - a single tick of shortage - with no buffer or gradual response.
- The forage dearth health debit (`FORAGE_DEARTH_HEALTH_PER_TICK`) and the water debit are independent, so a dry dearth day costs both; that is plausible but not documented as an intended stack.
- No recovery bonus for a full tank beyond avoiding the loss.

## Fix

- Make the stress proportional to the shortfall fraction (e.g. `drawn / required`) and document the stacking with dearth in the apiary guide.
