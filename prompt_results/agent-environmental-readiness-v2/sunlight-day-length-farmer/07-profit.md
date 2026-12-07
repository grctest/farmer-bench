# Stage 7 — Profit

Does a fixed-seed 365-day year reward synchronising sensitive stages with light
and thermal time through yield, or is day length cosmetic?

## What is supposed to happen

A light-paced operation should be able to plant so that flowering lands in a
favourable light/thermal window and see that choice in harvested yield and
revenue.

## What the code does

- Development feeds `yieldPotential` indirectly: GDD sets stage, stage gates
  stresses, stresses fold into `dailyQualityProduct`, and
  `biologicalYield(potential, dailyQualityProduct)` sets the lot
  (`src/farmbench/engine/yield.ts`).
- Planting-date yield penalties are `timing-curves.ts#calibratedPlantingYieldFactor`.
- Revenue settles at the engine quote (`markets.ts#spotQuoteForLot`).

## What works

- Because stage gates heat/Ky/pest, solar/vernalization changes do propagate to
  yield in principle.
- Planting-date penalties give an immediate, readable cost to a bad sowing date.

## Gaps for an AI agent

- **Inherited Critical: a light-sensitive crop cannot mature in-year on seed 1,
  and no light-driven counterfactual exists.** If a stand's `gddTarget` exceeds
  the season's accrued GDD (or vernalization never completes), it stays
  vegetative/grain_fill through day 365 and is harvested immature, so there is
  no profitable "light-paced" year to reward. This audit could not run seed 1 to
  confirm the exact crop, but the mechanism (vernalization hold + fixed stage
  ladder + finite 365-day GDD) is present in
  `phenology.ts#stageForStandGdd` and `agronomy.ts#quarterlyCropGdd`
  (finding S-01).
- There is no A/B harness that runs the same seed with and without solar or
  photoperiod gating, so the agent cannot attribute a profit difference to the
  light edge.
- Profitability is dominated by the other quality channels; with nutrient/water
  stress already near zero, the marginal value of optimal stage timing is small
  and invisible.

## Fix direction

- Add a light-driven counterfactual run (solar/vernalization disabled) to the
  verification harness and compare harvested yield on the same seed.
- Publish a per-channel quality breakdown so the agent can see how much of the
  loss is light/thermal vs other stress.
