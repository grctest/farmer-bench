# Stage 5 - Drydown

Goal: the field's drydown rate changes how fast grain moisture falls toward equilibrium
after rain, and the agent can plan harvest timing from it.

## What works

- `FieldWeatherProfile.drydownRatePctPerDay` is a declared, bounded attribute
  (`weather.ts`, docs: "moisture points/day"), settable through
  `set_field_microclimate` in 0..10.
- The field drydown authority is `harvest-moisture.ts#estimateFieldHarvestMoisturePct`
  (and the humidity-aware `#estimateFieldHarvestMoistureWithHumidityPct`): each day between
  maturity and harvest removes `rate * temperatureFactor * vpdFactor` points and adds
  rain rewet toward a 35% ceiling, floored at 0. `#estimateCalibratedHarvestMoisturePct`
  layers calibrated corn drydown and soybean EMC and accepts
  `drydownRateOverridePctPerDay`.
- Harvest completion consumes the profile rate:
  `crop-completion.ts#estimateHarvestMoisture` takes
  `drydownRateOverridePctPerDay`; `crop-completion-harvest.ts` resolves
  `fieldWeatherProfileForField(field).drydownRatePctPerDay` (explicit field value first)
  and passes it; the zoned commit path `crop-zone-commit.ts` does the same. Observation's
  harvest explain block and `get_field_harvest_outlook` publish the same estimate.
- A zero rate means "unset" in the call sites: they fall back to the calibrated default
  rather than treating zero as "no drydown". The benchmark-loam catalog entry carries 0,
  so a field assigned it behaves like an unset rate.

## What is broken or missing

- The drydown window's weather is regional. `crop-completion.ts#estimateHarvestMoisture`
  builds its maturity-to-harvest day series with `weatherForRunDay` (657-668), not
  `weatherForField` with the profile. A frost pocket's cooler nights and different rain do
  not change that field's drydown trajectory; only the rate multiplier differs. See
  FMC-08.
- The prompt's design anchor `drying.ts#aerationEquilibriumMoisturePct` is stored-grain
  aeration EMC (`4 + RH*0.18 + (20 - T)*0.02`, clamped 4..35, consumed by the aeration
  action at 2186), not field drydown. It never reads `drydownRatePctPerDay`. The live
  field concept is `harvest-moisture.ts`. This is an anchor mismatch, not a broken
  feature; no source change is needed beyond documentation.
- `get_field_harvest_outlook` passes `relativeHumidityPct: weatherDays.map(() => undefined)`,
  so it always uses the neutral-VPD estimate even though generated weather carries
  humidity.

## Evidence

`src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` (30-54),
`#estimateCalibratedHarvestMoisturePct` (270-315),
`src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` (595-684),
`src/farmbench/engine/crop-completion-harvest.ts` (516-535),
`src/farmbench/engine/crop-zone-commit.ts` (325-340),
`src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` (1193-1208),
`src/farmbench/tools/registry/quotes.ts#getFieldHarvestOutlook` (1095-1161).
