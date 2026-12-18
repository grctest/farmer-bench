# Stage 5 - Fertility

## What works (source-verified)

- One fertility authority now exists: `#heatFertilityFactor`
  (`livestock-ration.ts:886-909`) is used by `#conceptionProbability`
  (532-565) for AI and natural service (which pass `tMaxC` and `rhPct`,
  `registry-livestock-husbandry.ts:440-446`, `532-538`) and by
  `thiConceptionPenalty` (`livestock-breeding.ts:346-350`) for gestation loss.
  The previous H1 (two incompatible authorities) is **resolved**.
- `heatFertilityFactor` now has a live engine caller, so the previous L2
  (barrel-only) is **resolved**.
- `advanceHerdGestation` is the live Night authority and receives `tMaxC` and
  `rhPct` (`livestock-tick.ts:783-789`, `livestock-breeding.ts:237-340`).
- Heat detection quality, semen SKU and nitrogen tank state also price
  conception (`livestock-ration.ts:504-565`).

## Gaps for an agent

- Gestation heat loss is rolled only on the calving day, inside
  `if (advanced.calved)` (`livestock-breeding.ts:290-304`): heat during
  pregnancy has no effect (M1).
- Timed AI passes `tMaxC` but not `rhPct`, so it runs at the 50% reference
  humidity (`advanced-reproduction.ts:281-285`,
  `livestock-genetics.ts:877-914`); embryo transfer ignores heat entirely
  (`advanced-reproduction.ts:403-411`) (M2).
- Fertility heat stress begins at 27 C (`HEAT_BANDS.fertilityOnsetC`) but no
  readout or alert shows it until the 32 C danger band (M3).
- Pregnancy-loss risk is not published by any tool; the agent sees it only as
  a missing calf.

## Verdict

**Functional**: ambient heat really reduces conception and raises pregnancy
loss, but the loss is evaluated at the wrong moment and the paths disagree on
humidity input.
