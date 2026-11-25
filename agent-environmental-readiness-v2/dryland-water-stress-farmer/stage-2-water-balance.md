# Stage 2 — Water balance

**Functional.** Each field's soil water is stepped from real weather every phase with infiltration, runoff, drainage and ET; dry spells now come from a calibrated precipitation generator.

## Design intent

`lat.md/crops.md#Soil` and `lat.md/weather.md#Daily weather` expect texture-based soil physics and seeded daily rainfall/ET; `lat.md/land-water.md` covers drainage and water operations (deliberately excluded by this persona).

## What works

- `updateSoilWithFlux` (`soil.ts#updateSoilWithFlux:466-549`) applies infiltration, gravity/tile drainage and `et = min(waterAfterDrain - wiltingPoint, et0Mm)`, then stores a `SoilWaterFlux` including `evapotranspirationMm`, `infiltrationMm`, `runoffMm` and `drainageMm`. Water is clamped at wilting point.
- `settleFieldWeatherAndSoil` calls it each phase with `precipMm = precip/4` and `et0Mm = et0/4` (`agronomy-field-weather.ts:203-209`), and `createAgronomySystem` maps it across all managed fields on every tick (`agronomy.ts:615-651`, 1460 ticks/year).
- Daily precipitation is now drawn from `gammaPrecipMm` with wet-state Markov persistence (`weather.ts:336-353`), so `PRECIPITATION_GAMMA` is a live generator input rather than an unused calibration table.
- Drought events suppress precipitation (`drought ? 0 : precip`, `agronomy-field-weather.ts:204`; `agronomy.ts:798`) and raise ET0 via the regime multiplications (`weather.ts:995-1001`), giving a real exogenous dry spell.

## What is broken / missing for an AI agent

- ET0 is a simple temperature proxy `(tMean + 10)/5 + 0.5·u1` (`weather.ts:354`) rather than a Penman–Monteith/Ames-anchor ET (`AMES_ANCHOR.et0MmPerDay = 3.2` is a calibration target only), so absolute demand magnitude is provisional.
- Bare fields accrue `field.gddAccrued` (`agronomy.ts:707-710,815`) but soil water is still stepped; an agent cannot attribute a water change to a stand vs bare soil without linking field/stand observations.
- The persona cannot rescue with irrigation (by design), so the moisture-aware decision levers available are only crop choice, planting date and stand population — of which only population is exposed as a caller override (stage 4).

## How to fix

Optionally replace the ET0 proxy with a calibrated ET0 path anchored at `AMES_ANCHOR.et0MmPerDay` while preserving stream isolation; expose the daily `SoilWaterFlux` fields through `FieldObservation` so the agent can see infiltration/ET/drainage in mm. Preserve the current water-balance regression baseline while adding the observations.

Citations: [[lat.md/crops#Soil]], [[lat.md/weather#Daily weather]], [[lat.md/simulation#Determinism]].
