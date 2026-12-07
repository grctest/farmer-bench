# Stage 6 - Lifecycle timing: none by design

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| No growth curve | `SPECIES_GROWTH_CURVES` has no `guardian_dog` entry | source-verified |
| No reproduction | no `BREEDING_WINDOWS`/`REPRODUCTION_CURVES` entry for the dog; `herdBreedingSpecies` returns null for it | source-verified |
| Calibrated baseline | `guardian_dog: { daysToMarket: 0, FCR: 3, mortality: 0.0002, manure: 0.5 }` (`src/farmbench/engine/calibrated-livestock.ts`) | source-verified |

## Findings

None new. The absence is intentional and enforced by the species-keyed tables; a breeding attempt on a dog herd has no window and cannot create gestation state.
