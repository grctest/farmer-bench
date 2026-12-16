# Findings and fixes - small-ruminant sheep/lamb farmer

Source-only audit; no runtime probe.

## No new findings reproduced

The seven-stage loop was re-checked against current source. F12-01 (species-chore Night wiring) and F12-02 (shear care stamp) are not reproduced:

- `advanceSpeciesChoresNight` (`src/farmbench/engine/species-husbandry.ts:937`) runs from the shared Night pass in `src/farmbench/engine/labor-system.ts`.
- `shearWool` (`src/farmbench/engine/animal-enterprises.ts:266`) and the husbandry shear path (`src/farmbench/engine/livestock-husbandry.ts:2021`) both guard on `woolLastShearYearIndex`, so one clip per crop year is shared and `shearReliefActive` (`:1795`) reads the same stamp.

Residual risks for the next runtime probe (not findings):

- The housing cap table is duplicated between the engine (`src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`) and the buy-side registry by design; `divergentHerdCapacitySpecies` is a build-time assertion surface with no gameplay caller.
- `MOVEMENT_RECORD_CAP` (`src/farmbench/engine/livestock-cohorts.ts`) is a legacy constant with no callers; `HERD_MOVEMENT_CAP` in `src/farmbench/engine/livestock-movements.ts` is the live bound.
- Whether the sheep enterprise clears feed, shearing and disease costs in one season needs a fixed-seed dispatcher run.
