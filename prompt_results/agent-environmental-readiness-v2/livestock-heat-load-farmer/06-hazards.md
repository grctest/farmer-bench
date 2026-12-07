# Stage 6 — Hazards

Do condition drift and heat-hazard triggers fire, and do warnings precede losses?

## What works

- Thermal bands produce explicit mortality and health penalties at 32/35 °C (`src/farmbench/engine/livestock-ration.ts:1122-1143`), and shelter mitigation is applied before settlement (`src/farmbench/engine/livestock-tick.ts:253-260`).
- `consequenceMortality` converts unmitigated thermal factor and parasite load into mortality (`livestock-tick.ts:939-945`); `dailyMortality` prices thermal stress, condition, disease and age (`src/farmbench/engine/livestock-reserves.ts:196-271`).
- Condition drift is a real settlement (`conditionDrift` in `livestock-reserves.ts`, consumed by the tick), so heat-driven health loss reaches body condition.
- Warnings are exposed before settlement: heat notices in husbandry (`livestock-husbandry.ts:245-249`) and forecast-based heat alerts (`observe-alerts.ts:2722`) carry enabling tools.

## What is missing or weak

- The heat loss in the tick is a *reported* loss (`heatLossCents`) aggregated into a notice (`livestock-tick.ts:854-871`, `:911-925`); thermal mortality itself enters `dMortality` (`:943-945`). The accounting split between book write-down, notice and actual head loss is not documented on the tool surface, so an agent cannot tell which part of "heat loss" is cash versus warning.
- Warning lead time depends on the forecast alert (`tMax >= HEAT_STRESS_TEMP_C`); there is no warning tied to the *band crossing* used by the tick (`HEAT_BANDS.mortalityOnsetC`), so the alert threshold and the loss threshold are separate constants.
- Notices can be truncated when many herds fire on one day; the notice array has no explicit prioritisation field.

## Evidence

- `src/farmbench/engine/livestock-ration.ts:1122`
- `src/farmbench/engine/livestock-tick.ts:854`, `:939`
- `src/farmbench/engine/livestock-reserves.ts:196` (`dailyMortality`)
- `src/farmbench/engine/observe-alerts.ts:2722`
