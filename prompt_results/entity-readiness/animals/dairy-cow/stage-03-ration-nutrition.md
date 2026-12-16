# Stage 3 - Ration and nutrition

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | feed/water; TMR mixing | source-verified | pass |
| Reachable | `SPECIES_RATIONS.dairy_cow` requires `tmr-ration` (substitutes hay, silage, cattle-grain, mineral-mix); `TMR_COMPONENTS` defines a farm-mixed TMR | source-verified | pass |
| Executed | `evaluateRation` scores omissions | source-verified | pass |
| Effective | Missing components cut yield and health through the husbandry multiplier | source-verified (code path) | pass |
| Observable | Incomplete-ration notice | source-verified | pass |
| Settled | Feed reserve at 30c/kg | source-verified | pass |

**Verdict.** Pass at source for component completeness; the magnitude of the yield cut was not re-probed. Colostrum for the calf uses `COLOSTRUM_WINDOW_DAYS`.
