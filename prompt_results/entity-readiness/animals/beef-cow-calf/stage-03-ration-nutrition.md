# Stage 3 - Ration and nutrition: good and bad

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Ration card | `SPECIES_RATIONS.beef_cow_calf = { required: ['hay','mineral-mix'], substitutes: ['silage','cattle-grain'] }` (`src/farmbench/engine/livestock-ration.ts`) | source-verified |
| Scoring | `#evaluateRation`: complete -> 1.0; substitute-only -> 0.7; starving -> 0.45 | source-verified |
| Live consumers | husbandry feed, `registry-livestock.ts` feed handler, `livestock-nutrition.ts` | source-verified |
| Switch shock | `#rationSwitchPenalty` (7 days, 0.6 health/day) from `livestock-husbandry.ts` | source-verified |
| Water | catalog 50 L/head/day; `#sizeWater` for cattle uses one space per 10 head; drought multiplier in `livestock-tick-helpers.ts` | source-verified |
| BCS gate | `BREEDING_WINDOWS.cow.minConditionScore = 2.5` (`src/farmbench/engine/livestock-breeding.ts`) | source-verified |
| Intake -> condition/milk | `advanceHerdDetail` and `finalizeHerdTick` consume feed sufficiency for condition and dairy yield | source-verified |

## Findings

None new.
