# Stage 3 - Ration and nutrition: the "forgot soy" trap

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Ration card | `SPECIES_RATIONS.swine = { required: ['cattle-grain','soy-meal','fodder-roots','mineral-mix'], substitutes: ['silage'] }` (`src/farmbench/engine/livestock-ration.ts`) | source-verified |
| Missing-soy penalty | `#evaluateRation`: incomplete with a substitute -> 0.7; no substitute -> 0.45 completeness multiplier consumed by gain/health | source-verified |
| Heat intake | `#heatIntakeFactor` live in the tick | source-verified |
| Water | 8 L/head/day from the catalog; drought/heat multipliers in `livestock-tick-helpers.ts` | source-verified |
| Colostrum | `COLOSTRUM_WINDOW_DAYS = 2` (`src/farmbench/engine/livestock-nutrition.ts`) | source-verified |

## Findings

None new. A corn-rich farm without soy-meal scores incomplete and loses gain and health; silage cannot restore the protein/mineral balance because it is only one substitute.
