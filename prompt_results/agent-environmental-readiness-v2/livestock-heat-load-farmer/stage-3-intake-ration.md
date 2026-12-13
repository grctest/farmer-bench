# Stage 3 - Intake and ration response

Goal: heat-adjusted intake cuts feed demand, and the gain/milk math follows from the
reduced intake.

## What works

- `thermalReserveForHerd` (`livestock-tick.ts`) computes `thermalFactor` from
  `heatFactorForHerd` at `tMaxC >= 32`, including humidity, airflow, density, water
  availability, shelter and shorn-fleece relief.
- The tick folds `thermalFactor` into `effectiveYieldMultiplier` (milk/eggs/product) and
  `effectiveDiscipline.gainMultiplier` (weight gain), and scales mortality by
  `1/thermalFactor` clamped to 0.75..1.25. `finalizeHerdTick` also books a realized heat
  loss in cents: `(1 - thermalFactor) * valuePerHead * head * 0.02` plus a small
  consequence-mortality share.
- `herdDiscipline` applies the same heat leg to `gainMultiplier`/`yieldMultiplier` for
  every herd, managed or not, and publishes a heat notice at 32 C.

## What is broken or missing

- **Heat never reduces feed demand.** `feedNeedPerHead` in `livestock-tick.ts`
  (1320-1398) is the catalog baseline, the winter hay/silage ration or the cold uplift;
  the heat factor is not applied. A herd at 38 C consumes and pays for the same kilograms
  while producing up to 30% less. The help text describes the intake cut as appetite loss,
  but appetite loss is not simulated, so the agent cannot economize feed during a heat
  event. See HL-02.
- **Unmanaged layer flocks pay the heat penalty twice.** In `livestock-tick.ts`
  (833-839, 876-907), `baselineHeatFactor = heatIntakeFactor(runWx.tMaxC)` is multiplied
  into the yield for a layer herd without a husbandry seam, while `thermalFactor` is
  already the same heat factor in the same product. Managed layers get it once. See HL-01.
- No ration switch or TMR adjustment is recommended for heat: `evaluateRation`/`ration
  SwitchPenalty` do not read the heat band, and no tool offers a hot-weather ration.

## Evidence

`src/farmbench/engine/livestock-tick.ts` (262-289, 833-911, 1320-1398),
`src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (215-286),
`src/farmbench/engine/livestock-ration.ts#heatIntakeFactor` (925-981),
`#heatFactorForHerd` (1011-1048).
