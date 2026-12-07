# Stage 3 - Ration and nutrition: good and bad

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| TMR card | `SPECIES_RATIONS.dairy_cow = { required: ['tmr-ration'], substitutes: ['hay','silage','cattle-grain','mineral-mix'] }`; a farm-mixed TMR needs all four `TMR_COMPONENTS` (`src/farmbench/engine/livestock-ration.ts`) | source-verified |
| Component shortfall | `#evaluateRation`: label-only TMR -> 0.75 substitute until components are recorded; partial mix -> 0.75; none -> 0.5; the multiplier feeds yield and health | source-verified |
| TMR yield premium | `productUnitsPerHead` gives 1.1x while `fedTMRUntilYear/Day` is current (`livestock-tick-helpers.ts`) | source-verified |
| Heat intake | `#heatIntakeFactor` live in the tick | source-verified |
| Water/FCR | 80 L/head/day catalog; FCR 6.5 in the growth curve | source-verified |
| Calf colostrum | `COLOSTRUM_WINDOW_DAYS = 2` (`src/farmbench/engine/livestock-nutrition.ts`) | source-verified |

## Findings

None new. Missing a TMR component cuts milk and health instead of only relabelling the ration.
