# Stage 3 - Ration and nutrition: the "forgot soy" trap

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_livestock` feed/water | source-verified | pass |
| Reachable | `SPECIES_RATIONS.swine` requires cattle-grain, soy-meal, fodder-roots, mineral-mix; silage is a substitute | source-verified | pass |
| Executed | `evaluateRation` reports each missing component; a substitute cannot fill the protein+mineral balance | source-verified | pass |
| Effective | Incomplete ration docks gain/health through the husbandry multiplier | source-verified (code path) | pass |
| Observable | Incomplete-ration notice names missing components | source-verified | pass |
| Settled | 2.5 kg/day feed and 3.0 FCR in the growth baseline | source-verified | pass |

**Verdict.** Pass at source: corn alone cannot complete the ration.
