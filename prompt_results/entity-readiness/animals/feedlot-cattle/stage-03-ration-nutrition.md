# Stage 3 - Ration and nutrition: good and bad

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Ration card | `SPECIES_RATIONS.feedlot = { required: ['cattle-grain','hay'], substitutes: ['silage'] }` (`src/farmbench/engine/livestock-ration.ts`) | source-verified |
| Scoring | `#evaluateRation`: complete 1.0; substitute-only 0.7; none 0.45 | source-verified |
| Grass-only penalty | `beefCarcassGrade` (`src/farmbench/engine/livestock-processing.ts`) runs `evaluateRation('feedlot', components)` and caps any incomplete ration at `standard` grade - a grass-only finish cannot earn prime/choice | source-verified |
| Switch shock | `#rationSwitchPenalty` from `livestock-husbandry.ts` | source-verified |
| Water | 40 L/head/day; heat/drought multipliers in `livestock-tick-helpers.ts` | source-verified |
| Intake -> gain | `livestock-tick.ts#finalizeHerdTick` gain from consumed feed | source-verified |

## Findings

None new. The grass-only grade cap is live and intentional (prompt note confirms).
