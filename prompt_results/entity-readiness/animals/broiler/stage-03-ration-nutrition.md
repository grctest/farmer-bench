# Stage 3 - Ration and nutrition: good and bad

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_livestock` feed/water actions | source-verified | pass |
| Reachable | `SPECIES_RATIONS.broiler` requires `broiler-starter`, `broiler-grower`, `broiler-finisher` (substitutes cattle-grain, soy-meal, layer-ration) | source-verified | pass |
| Executed | `evaluateRation` requires only the phase SKU for the herd's age (`broilerPhaseForAge`), so other phase SKUs are not "missing" | source-verified | pass |
| Effective | `src/farmbench/engine/livestock-husbandry.ts` docks gain 0.6x when the fed phase is wrong ("the bin dictates the curve") | source-verified | pass |
| Observable | Incomplete-ration notice names the missing components | source-verified | pass |
| Settled | Feed reserve debited at nominal 30c/kg | source-verified | pass |

**Phase-boundary drift (B-F3) is resolved at source.** `src/farmbench/engine/livestock-ration.ts#BROILER_PHASES` is the operative boundary: starter <= 21 d, grower <= 42 d, finisher thereafter, documented as authoritative over older planning prose (0-14/14-28/28-63). The shipped engine consumes 21/42.

**Verdict.** Pass at source for phase-correct feeding and the wrong-phase penalty. `rationSwitchPenalty` exists over a 7-day transition; its realized gain cost was not re-probed.
