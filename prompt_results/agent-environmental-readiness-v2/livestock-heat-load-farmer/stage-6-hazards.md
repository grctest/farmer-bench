# Stage 6 - Hazards

Goal: condition drift and heat-hazard triggers settle losses, and warnings precede them.

## What works

- Thermal load reaches condition and mortality:
  - `thermalReserveForHerd` returns mortality and health penalties from the bands, scaled by shelter relief and the intake multiplier;
  - `livestock-tick.ts` adds `(1 - thermalFactor) * 0.0002` consequence mortality and feeds `stressLoad = min(1, thermalHealthPenalty/4 + disease + overstock*0.25)` into `updateLivestock` → `dailyMortality`/`conditionDrift` (`thermal` contributes -0.15 condition per unit and a mortality term above 0.5);
  - `finalizeHerdTick` applies the day's health penalties to `healthPct`.
- Heat losses are priced and notices are raised: `HERD_ATTRITION` carries the realized heat loss in cents, and `HUSBANDRY_DISCIPLINE` carries the heat notice from `herdDiscipline`.
- The water leg freezes proportionally and cuts intake; a frozen trough alert names `manage_water_ops`. Newborn cold-wet alerts name `manage_livestock`. A `depopulate`/cull path exists if the herd cannot be saved.

## What is broken or missing

- **Notices are truncated to three.** `herdDiscipline` returns `notices.slice(0, 3)`
  (livestock-husbandry.ts 617) after collecting heat, ration, phase, acidosis, parasite,
  fly, brooder, trough, ammonia, lameness, cold-wet and bedding notices. Heat is pushed
  first, but a herd with a brooder or parasite notice earlier in a later branch can lose a
  heat warning, and the truncation is silent (no `noticesDropped`). See HL-04.
- **The heat-loss notice names the wrong tool.** `HERD_ATTRITION` (livestock-tick.ts
  916-929) includes heat in its message but sets
  `enablingTool: 'manage_predation action=install controlId=electric_fence'` regardless of
  cause. An agent following it spends on predation control for a heat loss. See HL-07.
- **No heat danger notice of its own.** `COLD_STRESS_DANGER` exists for wind chill, but
  there is no `HEAT_STRESS_DANGER` notice in the tick; heat shows up only as a discipline
  line (possibly truncated) or an attrition notice after the fact.
- Forecast alerts exist only for layers and feedlots, and they call
  `forecastWeatherWithConfidence('farmbench', ...)` with a hardcoded seed rather than the
  run seed, so the forecast may not match the run's weather. See HL-05.

## Evidence

`src/farmbench/engine/livestock-tick.ts` (912-960, 1620-1650),
`src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (173-620),
`src/farmbench/engine/livestock-reserves.ts#dailyMortality` (196-260),
`#conditionDrift` (138-190),
`src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` (1600-1700).
