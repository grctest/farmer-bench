# Stage 5 - Drydown

## What works (source-verified)

- The profile's `drydownRatePctPerDay` is resolved in harvest completion
  (`src/farmbench/engine/crop-completion-harvest.ts` lines 746-753), zone commits
  (`crop-zone-commit.ts` lines 326-334) and the harvest explain projection
  (`observe-views.ts` lines 2981-2988), then fed to the harvest-moisture model
  (`src/farmbench/engine/harvest-moisture.ts`, which scales the rate by a
  temperature factor and a VPD factor).
- `estimateFieldHarvestMoistureWithHumidityPct` integrates weather into
  drydown, with saturation vapour pressure and aeration humidity inputs.
- Rain pauses drying and rewets toward a ceiling; the calibrated corn/soybean
  moisture targets and VPD bands live in `calibrated-weather.ts#CALIBRATED_DRYDOWN`.
- `aerationEquilibriumMoisturePct` (`src/farmbench/engine/drying.ts`) gives the
  stored-grain equilibrium, the companion of field drydown.

## Gaps for an agent

- The resolved profile rate is used, but the agent isn't shown the resulting moisture trajectory or harvest-date comparison between fields (Low).
- `harvest-moisture.ts` falls back to a 0.4 %/day default when no profile exists (`DEFAULT...` line 195), so an unprofiled field silently gets a generic rate (Low).

## Verdict

**Functional**: drydown rate really changes the moisture trajectory.
