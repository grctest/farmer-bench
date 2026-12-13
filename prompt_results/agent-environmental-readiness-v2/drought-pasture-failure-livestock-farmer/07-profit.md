# Stage 7 - Profit

Does a fixed-seed 365-day year reward drought preparation and aid and punish
neglect through mortality, or is it cosmetic?

Source-only: no season was run for this audit (RULES.md), so this is a
mechanics argument, not a measured P&L.

## What reaches the P&L

- Drought cuts pasture regrowth to 10% (`grazing.ts:130-135`) and raises water
  need 1.5x (`livestock-tick-helpers.ts:329-331`), which drains reserves and
  cuts sufficiency; the resulting condition/mortality terms settle in the Night
  tick.
- Disaster aid pays a real scheduled grant with a pool and a recovery cap
  (`tools/registry/disaster-aid.ts:259-315`).
- Buying feed/hay, filling water and filing documents cost real cash.

## What is cosmetic or mispriced

1. **Aid pays without a measured loss.** Any filing with acres gets a per-acre
   payment during a qualifying event (stage 6, item 4), so "prepare and document
   a loss" is not required - only "file during an event".
2. **The drought-family event mismatch can zero out aid.** A real heat dome or
   a `severe_drought` declaration pays nothing (stage 6, item 1).
3. **The demand multiplier is hidden.** Reserve days are over-reported by 1.5x
   during drought, so an agent budgeting from the readout under-prepares
   (stage 3).
4. **The persona counterfactual is a static soil patch.**
   `runner/lifecycle-drivers-environmental.ts` registers
   `drought-pasture-failure-livestock-farmer` through `soilLens` (soil water
   and N) - there is no herd, pasture, water or aid arm, so the committed lens
   proves nothing about drought survival.
5. **The reference year is unprofitable.** The README's published 365-day
   baseline is negative on seeds 1-3, so there is no profit baseline to compare
   a "prepared herd" against.

## Verdict

Drought is live and consequential (pasture collapse, higher water need, real
mortality), and aid is real money. But the aid path is not loss-linked, the
demand signal is hidden, and the drought-family event ids are inconsistent, so
the year rewards noticing an event and filing, not preparing a resilient herd.

## Fixes

- Link aid to a state-derived loss measure and admit the real event ids.
- Publish the drought-scaled need so preparation is informed.
- Add a herd-family counterfactual (reserve cover/health/mortality, prepared vs
  failed pasture) and a paired drought-vs-normal reference run.
