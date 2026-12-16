# Stage 3 - Water demand

## What works (source-verified)

- `LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER = 1.5` is applied in the live livestock sufficiency path (`livestock-tick-helpers.ts` line 335, water need per head), in care-need pricing (`care.ts` line 642) and in the tool readout (`registry-livestock.ts` line 2418).
- The multiplier raises demand, which consumes reserves and feeds thirst tiers and mortality - a real effect.
- Reserves are capped at current-day need with the multiplier, so fills cannot exceed the drought need.

## Gaps for an agent

- **The water-shortfall notice ignores the multiplier** (the prompt's caveat): the alert text reports the shortfall without the 1.5x drought basis, so the agent sees a smaller number than the one that drove the loss (Medium).
- The multiplier is flat (1.5) regardless of drought severity or species, though sheep and dairy have different water needs (Low).

## Fix

Pass the effective need (with the multiplier) into the notice and include the species daily water litres.

## Verdict

**Functional**: drought really raises per-head demand and drains reserves.
